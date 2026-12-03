import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Film, Hash, Sparkles, Upload, X } from 'lucide-react';
import { LANGUAGES, type TranslationDict } from '../i18n/translations';
import { api } from '../lib/api';
import type { LanguageCode, UserPublic, VideoItem } from '../types/gios';
import { GoogleSignInButton } from './GoogleSignInButton';

interface VideoUploadModalProps {
  open: boolean;
  currentUser: UserPublic | null;
  defaultLang: LanguageCode;
  t: TranslationDict;
  onClose: () => void;
  onGoogleLogin: () => Promise<void>;
  onVideoPublished: (video: VideoItem) => void;
}

const TOPIC_OPTIONS: Array<'architecture' | 'craft' | 'nature' | 'culinary' | 'design'> = [
  'architecture',
  'craft',
  'nature',
  'culinary',
  'design',
];

const MAX_BYTES = 120 * 1024 * 1024;

function parseHashtags(raw: string): string[] {
  const parts = raw
    .split(/[\s,]+/)
    .map((item) => item.trim().replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 30))
    .filter(Boolean);
  return Array.from(new Set(parts.map((p) => `#${p.toLowerCase()}`))).slice(0, 10);
}

export const VideoUploadModal: React.FC<VideoUploadModalProps> = ({
  open,
  currentUser,
  defaultLang,
  t,
  onClose,
  onGoogleLogin,
  onVideoPublished,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [durationSec, setDurationSec] = useState(15);
  const [resolution, setResolution] = useState('1080x1920');

  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [hashtagsRaw, setHashtagsRaw] = useState('');
  const [topic, setTopic] = useState<'architecture' | 'craft' | 'nature' | 'culinary' | 'design'>('design');
  const [language, setLanguage] = useState<LanguageCode>(defaultLang);

  const [uploading, setUploading] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLanguage(defaultLang);
  }, [defaultLang]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const parsedTags = useMemo(() => parseHashtags(hashtagsRaw), [hashtagsRaw]);

  if (!open) return null;

  const resetForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(null);
    setPreviewUrl(null);
    setDurationSec(15);
    setResolution('1080x1920');
    setTitle('');
    setCaption('');
    setHashtagsRaw('');
    setTopic('design');
    setLanguage(defaultLang);
    setProgressPct(0);
    setError('');
  };

  const handleClose = () => {
    if (uploading) return;
    resetForm();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    setError('');
    if (!picked) return;

    const lower = picked.name.toLowerCase();
    const validType =
      picked.type.startsWith('video/') ||
      lower.endsWith('.mp4') ||
      lower.endsWith('.mov') ||
      lower.endsWith('.webm') ||
      lower.endsWith('.m4v');

    if (!validType) {
      setError(t.upload.invalidFile);
      return;
    }
    if (picked.size > MAX_BYTES) {
      setError(t.upload.fileTooLarge);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const objectUrl = URL.createObjectURL(picked);
    setFile(picked);
    setPreviewUrl(objectUrl);

    if (!title.trim()) {
      const base = picked.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      if (base) setTitle(base.slice(0, 100));
    }
  };

  const handleSignIn = async () => {
    setError('');
    setSigningIn(true);
    try {
      await onGoogleLogin();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      setError(t.upload.signInRequired);
      return;
    }
    if (!file || !title.trim()) return;

    setUploading(true);
    setProgressPct(2);
    setError('');

    try {
      const uploaded = await api.uploadVideoMedia(file, (pct) => {
        setProgressPct(pct);
      });
      setProgressPct(96);
      const published = await api.publishVideo({
        title: title.trim(),
        caption: caption.trim(),
        hashtags: parsedTags,
        topic,
        language,
        media_url: uploaded.media_url,
        duration_sec: durationSec,
        resolution,
        container: uploaded.container,
      });
      setProgressPct(100);
      resetForm();
      onVideoPublished(published.video);
    } catch (err) {
      setError((err as Error).message);
      setProgressPct(0);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs md:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-ink)] shadow-2xl md:rounded-2xl"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[var(--border-hairline)] md:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div className="min-w-0 pr-3">
            <h2 className="font-display text-base font-semibold truncate">{t.upload.title}</h2>
            <p className="mt-0.5 text-xs text-[var(--text-muted)] line-clamp-1">{t.upload.subtitle}</p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={handleClose}
            aria-label={t.common.close}
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full hover:bg-[var(--bg-surface)] disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 pb-safe space-y-4">
          {!currentUser ? (
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
                <Film className="h-5 w-5" />
              </div>
              <p className="text-sm text-[var(--text-ink)]">{t.upload.signInRequired}</p>
              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
              <div className="flex justify-center">
                <GoogleSignInButton onClick={handleSignIn} disabled={signingIn} />
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,.mp4,.mov,.webm,.m4v"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* Gallery / Device Storage Picker & Preview */}
              {!previewUrl ? (
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex w-full min-h-[132px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-center transition-colors hover:border-[var(--text-ink)]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-ink)] text-[var(--accent-contrast)]">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-semibold">{t.upload.pickVideo}</div>
                  <div className="text-xs text-[var(--text-muted)]">{t.upload.pickHint}</div>
                </button>
              ) : (
                <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-neutral-950">
                  <div className="relative mx-auto aspect-[9/16] max-h-[240px] w-full bg-neutral-950">
                    <video
                      src={previewUrl}
                      controls
                      playsInline
                      muted
                      onLoadedMetadata={(ev) => {
                        const vid = ev.currentTarget;
                        if (Number.isFinite(vid.duration) && vid.duration > 0) {
                          setDurationSec(Math.max(3, Math.round(vid.duration)));
                        }
                        if (vid.videoWidth > 0 && vid.videoHeight > 0) {
                          setResolution(`${vid.videoWidth}x${vid.videoHeight}`);
                        }
                      }}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-[var(--bg-surface)] px-3.5 py-2 text-xs text-[var(--text-ink)]">
                    <span className="truncate font-mono-tabular">
                      {file?.name} · {durationSec}s · {resolution}
                    </span>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileInputRef.current?.click()}
                      className="shrink-0 font-semibold underline disabled:opacity-40"
                    >
                      {t.upload.changeVideo}
                    </button>
                  </div>
                </div>
              )}

              {/* Title */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  {t.upload.videoTitle}
                </label>
                <input
                  type="text"
                  required
                  maxLength={140}
                  disabled={uploading}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.upload.videoTitlePlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:border-[var(--text-ink)] focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Description / Caption */}
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)]">
                  {t.upload.caption}
                </label>
                <textarea
                  rows={2}
                  maxLength={400}
                  disabled={uploading}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={t.upload.captionPlaceholder}
                  className="mt-1.5 w-full resize-none rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm focus:border-[var(--text-ink)] focus:outline-none disabled:opacity-60"
                />
              </div>

              {/* Hashtags (#) */}
              <div>
                <label className="flex items-center gap-1 text-xs font-medium text-[var(--text-muted)]">
                  <Hash className="h-3.5 w-3.5" />
                  <span>{t.upload.hashtags}</span>
                </label>
                <input
                  type="text"
                  disabled={uploading}
                  value={hashtagsRaw}
                  onChange={(e) => setHashtagsRaw(e.target.value)}
                  placeholder={t.upload.hashtagsPlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm focus:border-[var(--text-ink)] focus:outline-none disabled:opacity-60"
                />
                {parsedTags.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {parsedTags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono-tabular text-[11px]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Topic & Recommendation Language */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    {t.upload.topic}
                  </label>
                  <select
                    disabled={uploading}
                    value={topic}
                    onChange={(e) =>
                      setTopic(
                        e.target.value as 'architecture' | 'craft' | 'nature' | 'culinary' | 'design',
                      )
                    }
                    className="mt-1.5 w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium focus:border-[var(--text-ink)] focus:outline-none"
                  >
                    {TOPIC_OPTIONS.map((key) => (
                      <option key={key} value={key}>
                        {t.topics[key]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)]">
                    {t.upload.language}
                  </label>
                  <select
                    disabled={uploading}
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                    className="mt-1.5 w-full min-h-[42px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium focus:border-[var(--text-ink)] focus:outline-none"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label} · {l.native}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-[11px] text-[var(--text-muted)]">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-ink)]" />
                <span>{t.upload.recommendationNote}</span>
              </div>

              {/* Upload Progress */}
              {uploading && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span>{progressPct >= 95 ? t.upload.processing : t.upload.uploading}</span>
                    <span className="font-mono-tabular">{progressPct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className="h-full bg-[var(--accent-ink)] transition-[width] duration-150"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              )}

              {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

              <button
                type="submit"
                disabled={uploading || !file || !title.trim()}
                className="w-full min-h-[46px] rounded-xl bg-[var(--accent-ink)] px-4 py-3 text-sm font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90 disabled:opacity-45"
              >
                {uploading ? `${t.upload.uploading} ${progressPct}%` : t.upload.submitBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
