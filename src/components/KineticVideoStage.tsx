import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Eye,
  FileCode2,
  Heart,
  MessageSquare,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { resolveMediaUrl } from '../lib/api';
import type { AdNetworkType, MonetizationConfig, VideoItem } from '../types/gios';
import { InVideoAdSlot } from './InVideoAdSlot';

interface KineticVideoStageProps {
  video: VideoItem;
  isActive: boolean;
  isMuted: boolean;
  isBookmarked: boolean;
  t: TranslationDict;
  monetizationConfig: MonetizationConfig | null;
  onToggleMute: () => void;
  onLike: (videoId: string) => void;
  onToggleBookmark: (video: VideoItem) => void;
  onOpenComments: (video: VideoItem) => void;
  onOpenShare: (video: VideoItem) => void;
  onOpenInspect: (video: VideoItem) => void;
  onViewThreshold: (videoId: string) => void;
  onSeekBucket: (videoId: string, bucketIndex: number) => void;
  onAdTrack: (
    eventType: 'impression' | 'click' | 'midroll_complete',
    videoId: string,
    placement: 'in_video',
    network: AdNetworkType,
  ) => void;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export const KineticVideoStage: React.FC<KineticVideoStageProps> = ({
  video,
  isActive,
  isMuted,
  isBookmarked,
  t,
  monetizationConfig,
  onToggleMute,
  onLike,
  onToggleBookmark,
  onOpenComments,
  onOpenShare,
  onOpenInspect,
  onViewThreshold,
  onSeekBucket,
  onAdTrack,
}) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [heartBurst, setHeartBurst] = useState(false);
  const [inVideoAdVisible, setInVideoAdVisible] = useState(false);
  const [adPausedVideo, setAdPausedVideo] = useState(false);

  const viewSentRef = useRef(false);
  const midrollTriggeredRef = useRef(false);
  const lastTapRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);
  const heartTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const hasRealVideo = Boolean(video.video_url);

  const activeInVideoNetwork: AdNetworkType =
    monetizationConfig?.adsense.enabled && monetizationConfig.adsense.client_id
      ? 'adsense'
      : monetizationConfig?.monetag.enabled &&
          (monetizationConfig.monetag.zone_id || monetizationConfig.monetag.script_url)
        ? 'monetag'
        : 'custom_plugin';

  // Reset state when switching active video
  useEffect(() => {
    if (tapTimerRef.current) {
      window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
    }
    if (!isActive) {
      setIsPlaying(false);
      setInVideoAdVisible(false);
      setAdPausedVideo(false);
      if (videoElRef.current) {
        videoElRef.current.pause();
        videoElRef.current.currentTime = 0;
      }
      return;
    }
    setIsPlaying(true);
    setCurrentTime(0);
    viewSentRef.current = false;
    midrollTriggeredRef.current = false;
    setInVideoAdVisible(false);
    setAdPausedVideo(false);
  }, [isActive, video.video_id]);

  // Subtle ambient acoustic harmonic tone for kinetic image-only studies when unmuted
  useEffect(() => {
    if (hasRealVideo || !isActive || isMuted || !isPlaying || adPausedVideo) {
      if (gainNodeRef.current && audioCtxRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(0, audioCtxRef.current.currentTime, 0.08);
      }
      return;
    }
    try {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioCtxRef.current) {
        const ctx = new AudioCtor();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 196; // G3 calm stone resonance
        gain.gain.value = 0;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        audioCtxRef.current = ctx;
        gainNodeRef.current = gain;
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      if (gainNodeRef.current) {
        gainNodeRef.current.gain.setTargetAtTime(0.018, audioCtxRef.current.currentTime, 0.12);
      }
    } catch {
      // ignore autoplay block in strict WebView
    }
  }, [hasRealVideo, isActive, isMuted, isPlaying, adPausedVideo]);

  // Real HTML5 <video> play/pause sync for uploaded videos
  useEffect(() => {
    const el = videoElRef.current;
    if (!hasRealVideo || !el) return;
    el.muted = isMuted;
    if (isActive && isPlaying && !adPausedVideo) {
      void el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  }, [hasRealVideo, isActive, isPlaying, isMuted, adPausedVideo]);

  useEffect(() => {
    return () => {
      if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
      if (heartTimerRef.current) window.clearTimeout(heartTimerRef.current);
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => undefined);
      }
    };
  }, []);

  // 60fps kinetic timeline loop (used when video is a kinetic poster study)
  useEffect(() => {
    if (hasRealVideo || !isActive || !isPlaying || adPausedVideo) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setCurrentTime((prev) => {
        const next = prev + dt;
        return next >= video.duration_sec ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hasRealVideo, isActive, isPlaying, adPausedVideo, video.duration_sec]);

  // Honest 1-view trigger (2.5s watch threshold) & 50% in-video ad trigger outside setState updaters
  useEffect(() => {
    if (!isActive || !isPlaying || adPausedVideo) return;

    const thresholdSec = Math.min(2.5, Math.max(1.0, video.duration_sec * 0.35));
    if (!viewSentRef.current && currentTime >= thresholdSec) {
      viewSentRef.current = true;
      onViewThreshold(video.video_id);
    }

    if (
      !midrollTriggeredRef.current &&
      monetizationConfig?.ads_enabled &&
      monetizationConfig.in_video_enabled &&
      currentTime >= video.duration_sec * 0.5
    ) {
      midrollTriggeredRef.current = true;
      setInVideoAdVisible(true);
      if (monetizationConfig.in_video_mode === 'pause_overlay') {
        setAdPausedVideo(true);
      }
      onAdTrack('impression', video.video_id, 'in_video', activeInVideoNetwork);
    }
  }, [
    isActive,
    isPlaying,
    adPausedVideo,
    currentTime,
    video.duration_sec,
    video.video_id,
    monetizationConfig,
    activeInVideoNetwork,
    onViewThreshold,
    onAdTrack,
  ]);

  const progress = Math.min(1, Math.max(0, currentTime / video.duration_sec));

  // Smooth Ken Burns / camera drift transform
  const getMotionStyle = (): React.CSSProperties => {
    const phase = progress;
    switch (video.motion_preset) {
      case 'zoom_slow':
        return { transform: `scale(${1 + phase * 0.08})` };
      case 'pan_up':
        return { transform: `scale(1.08) translateY(${(0.5 - phase) * 3.5}%)` };
      case 'pan_right':
        return { transform: `scale(1.08) translateX(${(phase - 0.5) * 3.5}%)` };
      case 'breath':
        return { transform: `scale(${1.02 + Math.sin(phase * Math.PI * 2) * 0.03})` };
      case 'tilt_left':
        return { transform: `scale(1.09) translate(${(0.5 - phase) * 2.5}%, ${(phase - 0.5) * 2}%)` };
      default:
        return { transform: `scale(${1.04 + phase * 0.04})` };
    }
  };

  const handleStageTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      // Double-tap triggers Like (once if not already liked) without toggling play/pause
      if (tapTimerRef.current) {
        window.clearTimeout(tapTimerRef.current);
        tapTimerRef.current = null;
      }
      if (!video.liked_by_me) {
        onLike(video.video_id);
      }
      setHeartBurst(true);
      if (heartTimerRef.current) window.clearTimeout(heartTimerRef.current);
      heartTimerRef.current = window.setTimeout(() => setHeartBurst(false), 620);
      lastTapRef.current = 0;
      return;
    }

    lastTapRef.current = now;
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    tapTimerRef.current = window.setTimeout(() => {
      tapTimerRef.current = null;
      if (!adPausedVideo) {
        setIsPlaying((p) => !p);
      }
    }, 220);
  };

  const scrubToClientX = (el: HTMLDivElement, clientX: number) => {
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const targetSec = ratio * video.duration_sec;
    setCurrentTime(targetSec);
    if (hasRealVideo && videoElRef.current) {
      videoElRef.current.currentTime = targetSec;
    }
    const bucket = Math.min(19, Math.max(0, Math.floor(ratio * 20)));
    onSeekBucket(video.video_id, bucket);
  };

  const handleScrub = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    scrubToClientX(e.currentTarget, e.clientX);
  };

  const handleTouchScrub = (e: React.TouchEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const touch = e.touches[0];
    if (touch) {
      scrubToClientX(e.currentTarget, touch.clientX);
    }
  };

  // Build SVG path for Most Replayed heatmap curve
  const buckets = video.heatmap_buckets.length === 20 ? video.heatmap_buckets : new Array(20).fill(35);
  const svgWidth = 200;
  const svgHeight = 28;
  const points = buckets.map((val, idx) => {
    const x = (idx / (buckets.length - 1)) * svgWidth;
    const y = svgHeight - (Math.max(8, val) / 100) * (svgHeight - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const areaPath = `M 0,${svgHeight} L ${points.join(' L ')} L ${svgWidth},${svgHeight} Z`;

  return (
    <div className="relative h-full w-full overflow-hidden bg-neutral-950 select-none">
      {/* Kinetic or Uploaded Video Media Layer */}
      <div
        onClick={handleStageTap}
        className="relative h-full w-full cursor-pointer overflow-hidden"
      >
        {hasRealVideo ? (
          <video
            ref={videoElRef}
            src={resolveMediaUrl(video.video_url)}
            playsInline
            loop
            muted={isMuted}
            preload="metadata"
            onTimeUpdate={(ev) => {
              setCurrentTime(ev.currentTarget.currentTime);
            }}
            className="h-full w-full object-cover"
          />
        ) : (
          <img
            src={resolveMediaUrl(video.poster_url)}
            alt={video.title}
            referrerPolicy="no-referrer"
            style={getMotionStyle()}
            className="h-full w-full object-cover transition-transform duration-150 ease-linear will-change-transform"
          />
        )}

        {/* Measured optical contrast scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/45" />

        {/* Double-tap monochrome burst */}
        {heartBurst && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/90 text-neutral-950 shadow-2xl transition-transform duration-200 scale-110">
              <Heart className="h-10 w-10 fill-neutral-950" />
            </div>
          </div>
        )}

        {/* Pause indicator */}
        {!isPlaying && !adPausedVideo && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white backdrop-blur-md">
              <Play className="ml-0.5 h-7 w-7 fill-white" />
            </div>
          </div>
        )}
      </div>

      {/* Top Subtle Controls (Sound + Video Inspect Report) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between px-3 pt-[calc(2.85rem+env(safe-area-inset-top,0px))] lg:px-4 lg:pt-4">
        <div className="pointer-events-auto flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-white/90 sm:text-xs">
          <span className="truncate">{t.topics[video.topic as keyof typeof t.topics] ?? video.topic}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular shrink-0">{formatCompact(video.views_count)} {t.feed.views}</span>
        </div>
        <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenInspect(video);
            }}
            aria-label={t.feed.inspectMedia}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/70 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
          >
            <FileCode2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleMute();
            }}
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition-colors hover:bg-black/70 active:scale-95 focus-visible:outline-2 focus-visible:outline-white"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Right Thumb-Zone Action Stack (44x44 minimum hitboxes) */}
      <div className="absolute bottom-[5.25rem] right-2 z-20 flex flex-col items-center gap-1.5 sm:bottom-24 sm:right-3 sm:gap-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onLike(video.video_id);
          }}
          aria-label={t.feed.likes}
          className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-white transition-transform active:scale-95 sm:gap-1"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-colors sm:h-11 sm:w-11 ${
              video.liked_by_me
                ? 'border-white bg-white text-neutral-950'
                : 'border-white/25 bg-black/45 text-white hover:bg-black/70'
            }`}
          >
            <Heart className={`h-[18px] w-[18px] sm:h-5 sm:w-5 ${video.liked_by_me ? 'fill-neutral-950' : ''}`} />
          </span>
          <span className="font-mono-tabular text-[10px] font-medium sm:text-[11px]">{formatCompact(video.likes_count)}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenComments(video);
          }}
          aria-label={t.feed.comments}
          className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-white transition-transform active:scale-95 sm:gap-1"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md hover:bg-black/70 sm:h-11 sm:w-11">
            <MessageSquare className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
          </span>
          <span className="font-mono-tabular text-[10px] font-medium sm:text-[11px]">{formatCompact(video.comments_count)}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenShare(video);
          }}
          aria-label={t.feed.shares}
          className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-white transition-transform active:scale-95 sm:gap-1"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md hover:bg-black/70 sm:h-11 sm:w-11">
            <Share2 className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
          </span>
          <span className="font-mono-tabular text-[10px] font-medium sm:text-[11px]">{formatCompact(video.shares_count)}</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(video);
          }}
          aria-label={isBookmarked ? t.firebase.bookmarkSaved : t.firebase.bookmarkSave}
          className="flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 text-white transition-transform active:scale-95 sm:gap-1"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md transition-colors sm:h-11 sm:w-11 ${
              isBookmarked
                ? 'border-white bg-white text-neutral-950'
                : 'border-white/25 bg-black/45 text-white hover:bg-black/70'
            }`}
          >
            <Bookmark className={`h-[18px] w-[18px] sm:h-5 sm:w-5 ${isBookmarked ? 'fill-neutral-950' : ''}`} />
          </span>
        </button>
      </div>

      {/* Dual-Mode In-Video Ad Engine (AdSense / Monetag / Plugin) */}
      {inVideoAdVisible && monetizationConfig && (
        <InVideoAdSlot
          videoId={video.video_id}
          config={monetizationConfig}
          t={t}
          onClose={() => {
            setInVideoAdVisible(false);
            setAdPausedVideo(false);
            setIsPlaying(true);
            onAdTrack('midroll_complete', video.video_id, 'in_video', activeInVideoNetwork);
          }}
          onClickCta={() => {
            onAdTrack('click', video.video_id, 'in_video', activeInVideoNetwork);
          }}
        />
      )}

      {/* Bottom Creator Info + Most Replayed Heatmap + Scrub Bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 px-3 pb-2.5 pt-4 sm:px-4 sm:pb-4 sm:pt-6">
        <div className="mb-2 max-w-[calc(100%-3.75rem)] sm:mb-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-white sm:gap-2 sm:text-sm">
            <span className="shrink-0">@{video.author_username}</span>
            <span aria-hidden="true" className="text-white/50">·</span>
            <span className="truncate text-[11px] font-normal text-white/80 sm:text-xs">{video.author_display_name}</span>
          </div>
          <p className="mt-0.5 text-xs font-medium leading-snug text-white line-clamp-2 sm:mt-1 sm:text-sm">{video.title}</p>
          {video.caption && (
            <p className="mt-0.5 text-[11px] text-white/75 line-clamp-1 sm:text-xs">{video.caption}</p>
          )}
          {video.hashtags && video.hashtags.length > 0 && (
            <p className="mt-0.5 font-mono-tabular text-[10px] text-white/80 line-clamp-1 sm:text-[11px]">
              {video.hashtags.slice(0, 5).join(' ')}
            </p>
          )}
        </div>

        {/* Most Replayed Indicator Line */}
        <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px] text-white/85 sm:mb-1 sm:text-[11px]">
          <div className="flex min-w-0 flex-1 items-center gap-1">
            <Eye className="h-3 w-3 shrink-0 text-white/75 sm:h-3.5 sm:w-3.5" />
            <span className="truncate">{t.feed.mostReplayed}:</span>
            <span className="font-mono-tabular shrink-0 font-semibold text-white">
              {formatTime(video.most_replayed_start_sec)}–{formatTime(video.most_replayed_end_sec)}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setIsPlaying((p) => !p);
            }}
            className="flex min-h-[28px] shrink-0 items-center gap-1 font-mono-tabular text-white/90 hover:text-white sm:gap-1.5"
          >
            {isPlaying && !adPausedVideo ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>
              {formatTime(currentTime)} / {formatTime(video.duration_sec)}
            </span>
          </button>
        </div>

        {/* Interactive Scrub Bar with Most Replayed SVG Curve */}
        <div
          onClick={handleScrub}
          onTouchStart={handleTouchScrub}
          onTouchMove={handleTouchScrub}
          role="slider"
          aria-label="Video timeline"
          aria-valuemin={0}
          aria-valuemax={video.duration_sec}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          className="group relative flex min-h-[28px] cursor-pointer items-end pb-1 touch-none"
        >
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 bottom-1.5 h-5 w-full opacity-75 transition-opacity group-hover:opacity-100 sm:h-6"
          >
            <path d={areaPath} fill="rgba(255,255,255,0.28)" />
          </svg>
          <div className="relative h-1 w-full overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full bg-white transition-[width] duration-100 ease-linear"
              style={{ width: `${progress * 100}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
