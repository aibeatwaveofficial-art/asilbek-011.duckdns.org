import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  ChevronDown,
  ChevronUp,
  Code2,
  DollarSign,
  Film,
  Globe,
  HardDrive,
  Moon,
  Plus,
  RefreshCw,
  Sun,
  TrendingUp,
  User,
} from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { ArchitectureHubView } from './components/ArchitectureHubView';
import { DriveAssetsView } from './components/DriveAssetsView';
import { FeedAdSlotCard } from './components/FeedAdSlotCard';
import { CommentDrawer, InspectReportModal, ShareSheet } from './components/FeedModals';
import { KineticVideoStage } from './components/KineticVideoStage';
import { MonetizationStudioView } from './components/MonetizationStudioView';
import { ProfileKeysView } from './components/ProfileKeysView';
import { VideoUploadModal } from './components/VideoUploadModal';
import { LANGUAGES, TRANSLATIONS } from './i18n/translations';
import { api, setAuthToken, setTokenRefresher } from './lib/api';
import {
  ensureFirebaseUserDocs,
  subscribeBookmarks,
  toggleFirestoreBookmark,
  type FirestoreBookmark,
} from './lib/firestoreSync';
import { googleSignIn, googleSignOut, initGoogleAuth } from './lib/googleAuth';
import type {
  AdNetworkType,
  FeedEntry,
  LanguageCode,
  MonetizationConfig,
  UserPublic,
  VideoItem,
} from './types/gios';

type AppTab = 'feed' | 'analytics' | 'drive' | 'monetization' | 'account' | 'architecture';

export default function App() {
  const [lang, setLang] = useState<LanguageCode>('uz');
  const [darkMode, setDarkMode] = useState(false);
  const [activeTab, setActiveTab] = useState<AppTab>('feed');
  const [currentUser, setCurrentUser] = useState<UserPublic | null>(null);
  const [googleUser, setGoogleUser] = useState<FirebaseUser | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<FirestoreBookmark[]>([]);
  const [monetizationConfig, setMonetizationConfig] = useState<MonetizationConfig | null>(null);

  const topic = 'all';
  const [feed, setFeed] = useState<FeedEntry[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [loadingFeed, setLoadingFeed] = useState(true);

  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [commentVideo, setCommentVideo] = useState<VideoItem | null>(null);
  const [shareVideo, setShareVideo] = useState<VideoItem | null>(null);
  const [inspectVideo, setInspectVideo] = useState<VideoItem | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const likingIdsRef = useRef<Set<string>>(new Set());
  const t = TRANSLATIONS[lang];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  }, []);

  // Sync Tailwind .dark class on root html element
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const syncGoogleSession = useCallback(
    async (user: FirebaseUser, idToken: string, accessToken: string | null) => {
      setGoogleUser(user);
      setDriveToken(accessToken);
      try {
        const res = await api.loginWithGoogle(idToken);
        setAuthToken(res.token);
        setCurrentUser(res.user);
        void ensureFirebaseUserDocs(user, res.user.username).catch((err: Error) => {
          showToast(err.message);
        });
      } catch (err) {
        showToast((err as Error).message);
      }
    },
    [showToast],
  );

  // Auto-refresh backend JWT using active Firebase user if a 401 occurs after server reload
  useEffect(() => {
    setTokenRefresher(async () => {
      if (!googleUser) return null;
      const freshIdToken = await googleUser.getIdToken(true);
      const res = await api.loginWithGoogle(freshIdToken);
      setAuthToken(res.token);
      setCurrentUser(res.user);
      return res.token;
    });
    return () => setTokenRefresher(null);
  }, [googleUser]);

  // Listen to Firebase Google Auth state & automatically bind GIO.S account
  useEffect(() => {
    return initGoogleAuth(
      (user, idToken, accessToken) => {
        void syncGoogleSession(user, idToken, accessToken);
      },
      () => {
        setAuthToken(null);
        setCurrentUser(null);
        setGoogleUser(null);
        setDriveToken(null);
        setBookmarks([]);
      },
    );
  }, [syncGoogleSession]);

  const handleGoogleLogin = useCallback(async () => {
    const res = await googleSignIn();
    await syncGoogleSession(res.user, res.idToken, res.accessToken);
  }, [syncGoogleSession]);

  const handleGoogleLogout = useCallback(async () => {
    await googleSignOut();
    setAuthToken(null);
    setCurrentUser(null);
    setGoogleUser(null);
    setDriveToken(null);
    setBookmarks([]);
  }, []);

  // Gate Firestore bookmarks listener on authenticated Google user
  useEffect(() => {
    if (!googleUser) {
      setBookmarks([]);
      return;
    }
    return subscribeBookmarks(
      googleUser.uid,
      setBookmarks,
      (err) => showToast(err.message),
    );
  }, [googleUser, showToast]);

  const loadFeed = useCallback(
    async (selectedTopic: string, resetSeen = false, preferredLang?: LanguageCode) => {
      setLoadingFeed(true);
      try {
        const [feedRes, monRes] = await Promise.all([
          api.getFeed(selectedTopic, resetSeen, preferredLang ?? lang),
          api.getMonetizationConfig(),
        ]);
        setFeed(feedRes.entries);
        setMonetizationConfig(monRes.config);
        setActiveIndex(0);
        if (feedContainerRef.current) {
          feedContainerRef.current.scrollTo({ top: 0 });
        }
      } catch {
        // ignore network transient
      } finally {
        setLoadingFeed(false);
      }
    },
    [lang],
  );

  useEffect(() => {
    void loadFeed(topic, false, lang);
  }, [topic, lang, currentUser?.id, loadFeed]);

  // IntersectionObserver for vertical snap-scroll active item detection
  useEffect(() => {
    if (activeTab !== 'feed') return;
    const container = feedContainerRef.current;
    if (!container) return;
    const children = Array.from(container.querySelectorAll<HTMLElement>('[data-feed-idx]'));
    if (children.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number(entry.target.getAttribute('data-feed-idx'));
            if (Number.isFinite(idx)) setActiveIndex(idx);
          }
        }
      },
      { root: container, threshold: [0.6] },
    );

    children.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [feed, activeTab]);

  const scrollToIndex = useCallback((idx: number) => {
    const container = feedContainerRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[data-feed-idx="${idx}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  // Desktop keyboard Up/Down navigation
  useEffect(() => {
    if (activeTab !== 'feed') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(Math.min(feed.length - 1, activeIndex + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(Math.max(0, activeIndex - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, activeIndex, feed.length, scrollToIndex]);

  const handleLike = useCallback(
    async (videoId: string) => {
      if (!currentUser) {
        showToast(t.feed.signInToLike);
        return;
      }
      if (likingIdsRef.current.has(videoId)) return;
      likingIdsRef.current.add(videoId);

      // Optimistic 1-user-1-like toggle synced back with authoritative server state
      const snapshot: { prev: { liked_by_me: boolean; likes_count: number } | null } = { prev: null };
      setFeed((prev) =>
        prev.map((item) => {
          if (item.type === 'video' && item.video_id === videoId) {
            snapshot.prev = { liked_by_me: item.liked_by_me, likes_count: item.likes_count };
            const nextLiked = !item.liked_by_me;
            const nextCount = Math.max(0, item.likes_count + (nextLiked ? 1 : -1));
            return { ...item, liked_by_me: nextLiked, likes_count: nextCount };
          }
          return item;
        }),
      );

      try {
        const res = await api.toggleLike(videoId);
        setFeed((prev) =>
          prev.map((item) =>
            item.type === 'video' && item.video_id === videoId
              ? { ...item, liked_by_me: res.liked, likes_count: res.likes_count }
              : item,
          ),
        );
      } catch (err) {
        if (snapshot.prev) {
          const revert = snapshot.prev;
          setFeed((prev) =>
            prev.map((item) =>
              item.type === 'video' && item.video_id === videoId
                ? { ...item, liked_by_me: revert.liked_by_me, likes_count: revert.likes_count }
                : item,
            ),
          );
        }
        showToast((err as Error).message);
      } finally {
        likingIdsRef.current.delete(videoId);
      }
    },
    [currentUser, showToast, t.feed.signInToLike],
  );

  const handleToggleBookmark = useCallback(
    async (video: VideoItem) => {
      if (!googleUser) {
        showToast(t.firebase.bookmarkSignIn);
        return;
      }
      const currentlySaved = bookmarks.some((b) => b.videoId === video.video_id);
      try {
        const saved = await toggleFirestoreBookmark(googleUser.uid, video, currentlySaved);
        showToast(saved ? t.firebase.bookmarkSaved : t.firebase.bookmarkSave);
      } catch (err) {
        showToast((err as Error).message);
      }
    },
    [bookmarks, googleUser, showToast, t.firebase.bookmarkSave, t.firebase.bookmarkSaved, t.firebase.bookmarkSignIn],
  );

  const handleRemoveBookmark = useCallback(
    async (bm: FirestoreBookmark) => {
      if (!googleUser) return;
      try {
        await toggleFirestoreBookmark(
          googleUser.uid,
          { video_id: bm.videoId, title: bm.title, author_username: bm.authorUsername },
          true,
        );
      } catch (err) {
        showToast((err as Error).message);
      }
    },
    [googleUser, showToast],
  );

  const handleViewThreshold = useCallback(
    async (videoId: string) => {
      try {
        const res = await api.recordView(videoId, { countView: true });
        setFeed((prev) =>
          prev.map((item) =>
            item.type === 'video' && item.video_id === videoId
              ? { ...item, views_count: res.views_count }
              : item,
          ),
        );
        if (res.counted) {
          showToast(t.feed.viewCounted);
        }
      } catch {
        // ignore
      }
    },
    [showToast, t.feed.viewCounted],
  );

  const handleSeekBucket = useCallback(async (videoId: string, bucketIdx: number) => {
    try {
      const res = await api.recordView(videoId, { countView: false, replayedBucket: bucketIdx });
      setFeed((prev) =>
        prev.map((item) =>
          item.type === 'video' && item.video_id === videoId
            ? {
                ...item,
                heatmap_buckets: res.heatmap_buckets,
                most_replayed_start_sec: res.most_replayed_start_sec,
                most_replayed_end_sec: res.most_replayed_end_sec,
              }
            : item,
        ),
      );
    } catch {
      // ignore
    }
  }, []);

  const handleAdTrack = useCallback(
    async (
      eventType: 'impression' | 'click' | 'midroll_complete',
      videoId?: string,
      _placement?: 'feed' | 'in_video',
      _network?: AdNetworkType,
    ) => {
      try {
        const mappedEvent = eventType === 'midroll_complete' ? 'in_video_complete' : eventType;
        await api.trackMonetizationEvent(mappedEvent, videoId);
      } catch {
        // ignore
      }
    },
    [],
  );

  const handleVideoPublished = useCallback(
    (newVideo: VideoItem) => {
      setUploadModalOpen(false);
      setFeed((prev) => [
        newVideo,
        ...prev.filter((entry) => !(entry.type === 'video' && entry.video_id === newVideo.video_id)),
      ]);
      setActiveTab('feed');
      setActiveIndex(0);
      window.setTimeout(() => {
        feedContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
      showToast(t.upload.uploadSuccess);
    },
    [showToast, t.upload.uploadSuccess],
  );

  const activeEntry = feed[activeIndex];
  const activeVideo = activeEntry?.type === 'video' ? activeEntry : null;

  return (
    <div
      className={`bg-[var(--bg-canvas)] text-[var(--text-ink)] marble-vein-surface flex flex-col lg:flex-row ${
        activeTab === 'feed' ? 'h-[100dvh] overflow-hidden lg:h-dvh' : 'min-h-[100dvh]'
      }`}
    >
      {/* Desktop Left Navigation Rail */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between border-r border-[var(--border-hairline)] bg-[var(--bg-elevated)]/85 backdrop-blur-md px-5 py-6">
        <div>
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-bold tracking-tight whitespace-nowrap">GIO.S</span>
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? t.common.lightMarble : t.common.darkObsidian}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setUploadModalOpen(true)}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-ink)] px-3.5 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] shadow-xs transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" />
            <span>{t.nav.upload}</span>
          </button>

          <nav className="mt-5 space-y-1.5">
            {(
              [
                { id: 'feed', label: t.nav.feed, icon: Film },
                { id: 'analytics', label: t.nav.analytics, icon: TrendingUp },
                { id: 'drive', label: t.nav.drive, icon: HardDrive },
                { id: 'monetization', label: t.nav.monetization, icon: DollarSign },
                { id: 'account', label: t.nav.account, icon: User },
                { id: 'architecture', label: t.nav.architecture, icon: Code2 },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === id
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-ink)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </nav>

          {/* Language Switcher (kg / uz / ru / en) */}
          <div className="mt-8 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
              <Globe className="h-3.5 w-3.5" />
              <span>Language</span>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    lang === l.code
                      ? 'border-[var(--text-ink)] bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {l.label} · {l.native}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Signed-in Summary */}
        <div className="border-t border-[var(--border-hairline)] pt-4 text-xs">
          {currentUser ? (
            <button
              type="button"
              onClick={() => setActiveTab('account')}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 text-left hover:border-[var(--text-ink)]"
            >
              <div className="font-semibold truncate">{currentUser.display_name}</div>
              <div className="mt-0.5 font-mono-tabular text-[var(--text-muted)] truncate">@{currentUser.username}</div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void handleGoogleLogin()}
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-medium hover:border-[var(--text-ink)]"
            >
              {t.account.loginTab}
            </button>
          )}
        </div>
      </aside>

      {/* Mobile Header: Floating Translucent Overlay on Feed, Compact Sticky Bar on Other Tabs */}
      <header
        className={`z-30 lg:hidden pt-safe pl-safe pr-safe ${
          activeTab === 'feed'
            ? 'fixed inset-x-0 top-0 pointer-events-none bg-gradient-to-b from-black/55 via-black/20 to-transparent'
            : 'sticky top-0 shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)]/92 backdrop-blur-md'
        }`}
      >
        <div className="flex h-10 items-center justify-between gap-2 px-3">
          <span
            className={`font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0 ${
              activeTab === 'feed' ? 'text-white drop-shadow-sm' : 'text-[var(--text-ink)]'
            }`}
          >
            GIO.S
          </span>
          <div
            className={`pointer-events-auto flex min-w-0 items-center gap-0.5 overflow-x-auto no-scrollbar ${
              activeTab === 'feed'
                ? 'rounded-full border border-white/15 bg-black/40 p-0.5 backdrop-blur-md'
                : 'gap-1'
            }`}
          >
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                  activeTab === 'feed'
                    ? lang === l.code
                      ? 'bg-white text-neutral-950'
                      : 'text-white/80 hover:text-white'
                    : lang === l.code
                      ? 'rounded-md bg-[var(--accent-ink)] px-2 py-1 text-[11px] text-[var(--accent-contrast)]'
                      : 'rounded-md px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {l.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? t.common.lightMarble : t.common.darkObsidian}
              className={`ml-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                activeTab === 'feed'
                  ? 'text-white/90 hover:bg-white/15'
                  : 'h-8 w-8 rounded-lg border border-[var(--border-hairline)]'
              }`}
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Region */}
      <main className="relative flex flex-1 min-h-0 min-w-0 flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] lg:pb-0">
        {activeTab === 'feed' && (
          <div className="flex flex-1 min-h-0 flex-col lg:h-dvh lg:flex-row">
            {/* Full-Bleed Center Feed Column */}
            <div className="relative flex flex-1 min-h-0 flex-col items-center justify-center overflow-hidden lg:py-4">
              {/* 9:16 Edge-to-Edge Snap-Scroll Stage */}
              <div className="relative flex w-full flex-1 min-h-0 items-center justify-center overflow-hidden px-0 lg:px-4">
                {loadingFeed ? (
                  <div className="flex h-full w-full items-center justify-center rounded-none border-0 bg-neutral-950 text-white lg:aspect-[9/16] lg:h-[88dvh] lg:w-auto lg:max-w-[440px] lg:rounded-3xl lg:border lg:border-[var(--border-hairline)] lg:bg-[var(--bg-surface)] lg:text-[var(--text-ink)]">
                    <span className="text-sm opacity-75">{t.common.loading}</span>
                  </div>
                ) : feed.length === 0 ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 border-0 bg-neutral-950 p-6 text-center text-white lg:aspect-[9/16] lg:h-[88dvh] lg:w-auto lg:max-w-[440px] lg:rounded-3xl lg:border lg:border-[var(--border-hairline)] lg:bg-[var(--bg-elevated)] lg:text-[var(--text-ink)]">
                    <p className="text-sm opacity-75">{t.feed.emptyFeed}</p>
                    <button
                      type="button"
                      onClick={() => void loadFeed('all', true, lang)}
                      className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-neutral-950 lg:bg-[var(--accent-ink)] lg:text-[var(--accent-contrast)]"
                    >
                      {t.feed.refreshCycle}
                    </button>
                  </div>
                ) : (
                  <div
                    ref={feedContainerRef}
                    className="h-full w-full snap-y snap-mandatory overflow-y-scroll touch-pan-y no-scrollbar border-0 bg-neutral-950 lg:aspect-[9/16] lg:h-[88dvh] lg:w-auto lg:max-w-[440px] lg:rounded-3xl lg:border lg:border-[var(--border-hairline)] lg:shadow-2xl"
                  >
                    {feed.map((entry, idx) => (
                      <section
                        key={entry.type === 'video' ? entry.video_id : `${entry.slot_id}-${idx}`}
                        data-feed-idx={idx}
                        className="h-full w-full snap-start snap-always"
                      >
                        {entry.type === 'video' ? (
                          <KineticVideoStage
                            video={entry}
                            isActive={idx === activeIndex}
                            isMuted={isMuted}
                            isBookmarked={bookmarks.some((b) => b.videoId === entry.video_id)}
                            t={t}
                            monetizationConfig={monetizationConfig}
                            onToggleMute={() => setIsMuted((m) => !m)}
                            onLike={handleLike}
                            onToggleBookmark={(v) => void handleToggleBookmark(v)}
                            onOpenComments={setCommentVideo}
                            onOpenShare={setShareVideo}
                            onOpenInspect={setInspectVideo}
                            onViewThreshold={handleViewThreshold}
                            onSeekBucket={handleSeekBucket}
                            onAdTrack={(eventType, vidId, placement, network) =>
                              void handleAdTrack(eventType, vidId, placement, network)
                            }
                          />
                        ) : monetizationConfig ? (
                          <FeedAdSlotCard
                            slot={entry}
                            config={monetizationConfig}
                            isActive={idx === activeIndex}
                            t={t}
                            onTrack={(eventType) =>
                              void handleAdTrack(
                                eventType,
                                undefined,
                                'feed',
                                entry.primary_network,
                              )
                            }
                            onOpenMonetization={() => setActiveTab('monetization')}
                          />
                        ) : null}
                      </section>
                    ))}
                  </div>
                )}

                {/* Desktop Up/Down Step Controls */}
                {feed.length > 1 && (
                  <div className="ml-4 hidden flex-col gap-2 lg:flex">
                    <button
                      type="button"
                      onClick={() => scrollToIndex(Math.max(0, activeIndex - 1))}
                      disabled={activeIndex === 0}
                      aria-label={t.feed.prevVideo}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] disabled:opacity-35"
                    >
                      <ChevronUp className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToIndex(Math.min(feed.length - 1, activeIndex + 1))}
                      disabled={activeIndex >= feed.length - 1}
                      aria-label={t.feed.nextVideo}
                      className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)] disabled:opacity-35"
                    >
                      <ChevronDown className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Desktop Right Contextual Rail (Anti-Fatigue, Most Replayed & Media Report) */}
            <aside className="hidden xl:flex xl:w-80 xl:shrink-0 xl:flex-col xl:gap-4 border-l border-[var(--border-hairline)] bg-[var(--bg-elevated)]/75 p-5 overflow-y-auto">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                <div className="text-xs font-semibold text-[var(--text-muted)]">{t.feed.antiFatigueActive}</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-ink)]">
                  {feed.length} {t.nav.feed.toLowerCase()} · @{activeVideo?.author_username ?? 'monetization'}
                </p>
                <button
                  type="button"
                  onClick={() => void loadFeed(topic, true, lang)}
                  className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 text-xs font-medium hover:border-[var(--text-ink)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{t.feed.refreshCycle}</span>
                </button>
              </div>

              {activeVideo && (
                <>
                  <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                    <div className="text-xs font-semibold text-[var(--text-muted)]">{t.feed.mostReplayed}</div>
                    <div className="mt-1 font-mono-tabular text-lg font-semibold">
                      {activeVideo.most_replayed_start_sec}s – {activeVideo.most_replayed_end_sec}s
                    </div>
                    <div className="mt-3 flex h-12 items-end gap-1">
                      {activeVideo.heatmap_buckets.map((val, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => void handleSeekBucket(activeVideo.video_id, idx)}
                          title={`${idx * 5}%`}
                          style={{ height: `${Math.max(15, val)}%` }}
                          className="flex-1 rounded-t-sm bg-[var(--text-ink)]/75 transition-opacity hover:opacity-100 opacity-70"
                        />
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
                    <div className="text-xs font-semibold text-[var(--text-muted)]">{t.feed.inspectMedia}</div>
                    <div className="mt-2 space-y-1.5 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">{t.feed.codec}</span>
                        <span className="font-mono-tabular font-medium">
                          {activeVideo.inspect_report.video_codec.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">{t.feed.resolution}</span>
                        <span className="font-mono-tabular font-medium">
                          {activeVideo.inspect_report.resolution}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[var(--text-muted)]">{t.feed.loudness}</span>
                        <span className="font-mono-tabular font-medium">
                          {activeVideo.inspect_report.loudness_lufs} LUFS
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectVideo(activeVideo)}
                      className="mt-3 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 text-xs font-medium hover:border-[var(--text-ink)]"
                    >
                      {t.feed.scenes} ({activeVideo.inspect_report.scenes.length})
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('analytics')}
                    className="flex w-full items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 text-xs font-medium transition-colors hover:border-[var(--text-ink)]"
                  >
                    <span className="flex items-center gap-2">
                      <TrendingUp className="h-3.5 w-3.5" />
                      <span>{t.nav.analytics}</span>
                    </span>
                    <span className="text-[var(--text-muted)]">→</span>
                  </button>
                </>
              )}
            </aside>
          </div>
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            currentUser={currentUser}
            t={t}
            onOpenMonetization={() => setActiveTab('monetization')}
            onOpenUpload={() => setUploadModalOpen(true)}
            onNotify={showToast}
          />
        )}

        {activeTab === 'drive' && (
          <DriveAssetsView
            t={t}
            googleUser={googleUser}
            accessToken={driveToken}
            onGoogleLogin={handleGoogleLogin}
            onGoogleLogout={handleGoogleLogout}
            onNotify={showToast}
          />
        )}

        {activeTab === 'monetization' && (
          <MonetizationStudioView
            currentUser={currentUser}
            t={t}
            onConfigUpdated={(nextCfg) => {
              setMonetizationConfig(nextCfg);
              void loadFeed(topic, false, lang);
            }}
            onGoogleLogin={handleGoogleLogin}
            onOpenAnalytics={() => setActiveTab('analytics')}
            onNotify={showToast}
          />
        )}

        {activeTab === 'account' && (
          <ProfileKeysView
            currentUser={currentUser}
            googleUser={googleUser}
            bookmarks={bookmarks}
            t={t}
            onUserChange={setCurrentUser}
            onGoogleLogin={handleGoogleLogin}
            onGoogleLogout={handleGoogleLogout}
            onRemoveBookmark={handleRemoveBookmark}
            onOpenArchitecture={() => setActiveTab('architecture')}
          />
        )}

        {activeTab === 'architecture' && <ArchitectureHubView t={t} />}
      </main>

      {/* Mobile / Android WebView Bottom Tab Bar with Centered "+" Upload Button */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)]/95 backdrop-blur-md lg:hidden pb-safe pl-safe pr-safe">
        <div className="grid h-[56px] grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('feed')}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-none transition-colors ${
              activeTab === 'feed' ? 'text-[var(--text-ink)] font-semibold' : 'text-[var(--text-muted)] font-medium'
            }`}
          >
            <Film className="h-[18px] w-[18px] shrink-0" />
            <span className="w-full truncate text-center">{t.navShort.feed}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('drive')}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-none transition-colors ${
              activeTab === 'drive' ? 'text-[var(--text-ink)] font-semibold' : 'text-[var(--text-muted)] font-medium'
            }`}
          >
            <HardDrive className="h-[18px] w-[18px] shrink-0" />
            <span className="w-full truncate text-center">{t.navShort.drive}</span>
          </button>

          {/* Centered Compact "+" Video Upload Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              aria-label={t.nav.upload}
              className="flex h-9 w-12 items-center justify-center rounded-xl bg-[var(--accent-ink)] text-[var(--accent-contrast)] shadow-sm transition-transform active:scale-95"
            >
              <Plus className="h-5 w-5 stroke-[2.4]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('monetization')}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[9.5px] sm:text-[10px] leading-none transition-colors ${
              activeTab === 'monetization' || activeTab === 'analytics'
                ? 'text-[var(--text-ink)] font-semibold'
                : 'text-[var(--text-muted)] font-medium'
            }`}
          >
            <DollarSign className="h-[18px] w-[18px] shrink-0" />
            <span className="w-full truncate text-center">{t.navShort.monetization}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('account')}
            className={`flex min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-none transition-colors ${
              activeTab === 'account' || activeTab === 'architecture'
                ? 'text-[var(--text-ink)] font-semibold'
                : 'text-[var(--text-muted)] font-medium'
            }`}
          >
            <User className="h-[18px] w-[18px] shrink-0" />
            <span className="w-full truncate text-center">{t.navShort.account}</span>
          </button>
        </div>
      </nav>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-xl border border-[var(--border-hairline)] bg-[var(--accent-ink)] px-4 py-2 text-center text-xs font-medium text-[var(--accent-contrast)] shadow-lg lg:bottom-6">
          {toast}
        </div>
      )}

      {/* Upload & Feed Drawers / Modals */}
      <VideoUploadModal
        open={uploadModalOpen}
        currentUser={currentUser}
        defaultLang={lang}
        t={t}
        onClose={() => setUploadModalOpen(false)}
        onGoogleLogin={handleGoogleLogin}
        onVideoPublished={handleVideoPublished}
      />

      <CommentDrawer
        video={commentVideo}
        currentUser={currentUser}
        t={t}
        onClose={() => setCommentVideo(null)}
        onGoogleLogin={handleGoogleLogin}
        onCommentAdded={(vid, newCount) => {
          setFeed((prev) =>
            prev.map((item) =>
              item.type === 'video' && item.video_id === vid ? { ...item, comments_count: newCount } : item,
            ),
          );
        }}
      />

      <ShareSheet
        video={shareVideo}
        t={t}
        onClose={() => setShareVideo(null)}
        onShared={(vid, newCount) => {
          setFeed((prev) =>
            prev.map((item) =>
              item.type === 'video' && item.video_id === vid ? { ...item, shares_count: newCount } : item,
            ),
          );
        }}
      />

      <InspectReportModal video={inspectVideo} t={t} onClose={() => setInspectVideo(null)} />
    </div>
  );
}
