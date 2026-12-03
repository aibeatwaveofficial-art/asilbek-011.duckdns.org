import React, { useEffect, useState } from 'react';
import { Check, Copy, Send, Share2, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { api } from '../lib/api';
import type { CommentItem, UserPublic, VideoItem } from '../types/gios';
import { GoogleSignInButton } from './GoogleSignInButton';

interface CommentDrawerProps {
  video: VideoItem | null;
  currentUser: UserPublic | null;
  t: TranslationDict;
  onClose: () => void;
  onGoogleLogin: () => Promise<void>;
  onCommentAdded: (videoId: string, newCount: number) => void;
}

export const CommentDrawer: React.FC<CommentDrawerProps> = ({
  video,
  currentUser,
  t,
  onClose,
  onGoogleLogin,
  onCommentAdded,
}) => {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!video) return;
    setLoading(true);
    setError('');
    api
      .listComments(video.video_id)
      .then((res) => setComments(res.comments))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [video]);

  if (!video) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setError('');
    try {
      const res = await api.addComment(video.video_id, body.trim());
      setComments((prev) => [res.comment, ...prev]);
      setBody('');
      onCommentAdded(video.video_id, res.comments_count);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs md:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[82dvh] w-full max-w-lg flex-col rounded-t-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-ink)] shadow-2xl md:rounded-2xl"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 rounded-full bg-[var(--border-hairline)] md:hidden" />
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-3.5">
          <div>
            <h3 className="font-display text-base font-semibold">{t.comments.title}</h3>
            <p className="text-xs text-[var(--text-muted)] truncate max-w-[260px]">{video.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-[var(--bg-surface)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {loading ? (
            <p className="text-sm text-[var(--text-muted)]">{t.common.loading}</p>
          ) : comments.length === 0 ? (
            <p className="py-6 text-center text-sm text-[var(--text-muted)]">{t.comments.empty}</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="border-b border-[var(--border-hairline)] pb-3 last:border-none">
                <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-semibold text-[var(--text-ink)]">@{c.username}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">{new Date(c.created_at).toLocaleDateString()}</span>
                </div>
                <p className="mt-1 text-sm leading-relaxed text-[var(--text-ink)]">{c.body}</p>
              </div>
            ))
          )}
        </div>

        <div className="border-t border-[var(--border-hairline)] p-4 pb-safe">
          {error && <p className="mb-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
          {currentUser ? (
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={t.comments.placeholder}
                maxLength={500}
                className="flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-ink)] placeholder:text-[var(--text-muted)] focus:border-[var(--text-ink)] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-ink)] px-4 py-2 text-sm font-medium text-[var(--accent-contrast)] whitespace-nowrap shrink-0"
              >
                <Send className="h-4 w-4" />
                <span>{t.comments.send}</span>
              </button>
            </form>
          ) : (
            <div className="flex flex-col items-center gap-2.5 text-center">
              <p className="text-xs text-[var(--text-muted)]">{t.comments.signInPrompt}</p>
              <GoogleSignInButton onClick={() => void onGoogleLogin()} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ShareSheetProps {
  video: VideoItem | null;
  t: TranslationDict;
  onClose: () => void;
  onShared: (videoId: string, newCount: number) => void;
}

export const ShareSheet: React.FC<ShareSheetProps> = ({
  video,
  t,
  onClose,
  onShared,
}) => {
  const [copied, setCopied] = useState(false);

  if (!video) return null;

  const shareUrl = `${window.location.origin}/?v=${encodeURIComponent(video.video_id)}`;

  const handleShareChannel = async (channel: string) => {
    if (channel === 'copy_link') {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // fallback ignored
      }
    } else if (channel === 'native' && navigator.share) {
      try {
        await navigator.share({ title: video.title, text: video.caption, url: shareUrl });
      } catch {
        return;
      }
    }
    try {
      const res = await api.recordShare(video.video_id, channel);
      onShared(video.video_id, res.shares_count);
    } catch {
      // ignore transient network failure after share sheet action
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs md:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto no-scrollbar rounded-t-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 pb-safe text-[var(--text-ink)] shadow-2xl md:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h3 className="font-display text-base font-semibold">{t.share.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-[var(--bg-surface)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-3 text-xs text-[var(--text-muted)] line-clamp-1">{video.title}</p>

        <div className="mt-4 grid grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => handleShareChannel('copy_link')}
            className="flex min-h-[44px] items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium hover:border-[var(--text-ink)]"
          >
            <span>{copied ? t.share.copied : t.share.copyLink}</span>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>

          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              type="button"
              onClick={() => handleShareChannel('native')}
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium hover:border-[var(--text-ink)]"
            >
              <span>{t.share.nativeShare}</span>
              <Share2 className="h-4 w-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleShareChannel('telegram')}
              className="flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium hover:border-[var(--text-ink)]"
            >
              {t.share.telegram}
            </button>
            <button
              type="button"
              onClick={() => handleShareChannel('whatsapp')}
              className="flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium hover:border-[var(--text-ink)]"
            >
              {t.share.whatsapp}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface InspectModalProps {
  video: VideoItem | null;
  t: TranslationDict;
  onClose: () => void;
}

export const InspectReportModal: React.FC<InspectModalProps> = ({ video, t, onClose }) => {
  if (!video) return null;
  const r = video.inspect_report;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs md:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85dvh] w-full max-w-lg overflow-y-auto no-scrollbar rounded-t-3xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 pb-safe text-[var(--text-ink)] shadow-2xl md:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <div>
            <h3 className="font-display text-base font-semibold">{t.feed.inspectMedia}</h3>
            <p className="font-mono-tabular text-xs text-[var(--text-muted)]">{r.report_path}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full hover:bg-[var(--bg-surface)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <div className="text-[var(--text-muted)]">{t.feed.codec}</div>
            <div className="mt-1 font-mono-tabular text-sm font-semibold">
              {r.video_codec.toUpperCase()} / {r.audio_codec.toUpperCase()}
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <div className="text-[var(--text-muted)]">{t.feed.resolution}</div>
            <div className="mt-1 font-mono-tabular text-sm font-semibold">
              {r.resolution} · {r.fps}fps
            </div>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <div className="text-[var(--text-muted)]">{t.feed.loudness}</div>
            <div className="mt-1 font-mono-tabular text-sm font-semibold">{r.loudness_lufs} LUFS</div>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
            <div className="text-[var(--text-muted)]">{t.feed.peakSegment}</div>
            <div className="mt-1 font-mono-tabular text-sm font-semibold">
              {video.most_replayed_start_sec}s–{video.most_replayed_end_sec}s
            </div>
          </div>
        </div>

        <div className="mt-4">
          <h4 className="text-xs font-semibold text-[var(--text-muted)]">{t.feed.scenes}</h4>
          <div className="mt-2 divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            {r.scenes.map((s) => (
              <div key={s.index} className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                <span className="font-medium">
                  {s.index}. {s.label}
                </span>
                <span className="font-mono-tabular text-[var(--text-muted)]">
                  {s.start_sec.toFixed(1)}s – {s.end_sec.toFixed(1)}s
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
