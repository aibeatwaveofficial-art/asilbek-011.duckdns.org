import React, { useEffect, useState } from 'react';
import { DollarSign, ExternalLink, X } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { AdNetworkType, MonetizationConfig } from '../types/gios';
import marbleHeroImg from '../assets/images/marble_texture_hero_1796228735211.jpg';
import { AdNetworkSlot } from './AdNetworkSlot';

interface InVideoAdSlotProps {
  videoId: string;
  config: MonetizationConfig;
  t: TranslationDict;
  onClose: () => void;
  onClickCta: () => void;
}

function pickPrimaryNetwork(config: MonetizationConfig): AdNetworkType {
  if (config.adsense.enabled && config.adsense.client_id) return 'adsense';
  if (config.monetag.enabled && (config.monetag.zone_id || config.monetag.script_url)) return 'monetag';
  return 'custom_plugin';
}

export const InVideoAdSlot: React.FC<InVideoAdSlotProps> = ({
  videoId,
  config,
  t,
  onClose,
  onClickCta,
}) => {
  const [countdown, setCountdown] = useState(3);
  const network = pickPrimaryNetwork(config);

  useEffect(() => {
    if (config.in_video_mode !== 'pause_overlay') return;
    setCountdown(3);
    const interval = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [videoId, config.in_video_mode]);

  const safeUrl = config.custom_plugin.fallback_url?.startsWith('http')
    ? config.custom_plugin.fallback_url
    : 'https://asilbek-011.duckdns.org';

  const hasLivePlugin =
    (network === 'adsense' &&
      config.adsense.enabled &&
      Boolean(config.adsense.client_id) &&
      Boolean(config.adsense.in_video_slot_id || config.adsense.feed_slot_id)) ||
    (network === 'monetag' &&
      config.monetag.enabled &&
      Boolean(config.monetag.zone_id || config.monetag.script_url)) ||
    (network === 'custom_plugin' &&
      config.custom_plugin.enabled &&
      Boolean(config.custom_plugin.script_url || config.custom_plugin.snippet_html));

  const networkLabel =
    network === 'adsense'
      ? 'Google AdSense'
      : network === 'monetag'
        ? 'Monetag'
        : config.custom_plugin.plugin_name || 'Ad Plugin';

  // Mode 1: Non-intrusive soft bottom ad container (video continues playing)
  if (config.in_video_mode === 'soft_card') {
    return (
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute inset-x-2.5 bottom-24 z-30 rounded-2xl border border-white/20 bg-neutral-950/92 p-3 text-white shadow-2xl backdrop-blur-md transition-all duration-200 sm:inset-x-3 sm:bottom-28 sm:p-3.5"
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
              <DollarSign className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-300">
                <span className="font-semibold text-white shrink-0">{t.monetization.adBadge}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{networkLabel}</span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-white line-clamp-1">
                {config.custom_plugin.fallback_title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            aria-label={t.common.close}
            className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-full text-neutral-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {hasLivePlugin ? (
          <div className="mt-2">
            <AdNetworkSlot
              network={network}
              config={config}
              variant="in_video"
              slotKey={`invideo-${videoId}`}
            />
          </div>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="truncate text-[11px] text-neutral-400">{t.monetization.inVideoSoftNotice}</span>
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                onClickCta();
              }}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-200 whitespace-nowrap"
            >
              <span>{config.custom_plugin.fallback_cta || t.monetization.learnMore}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </div>
    );
  }

  // Mode 2: 3-second pause ad overlay inside video player
  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-0 z-30 flex flex-col justify-between overflow-y-auto no-scrollbar bg-neutral-950/92 px-4 pb-4 pt-[calc(3.25rem+env(safe-area-inset-top,0px))] text-white backdrop-blur-md lg:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-neutral-300">
          <span className="font-semibold text-white shrink-0">{t.monetization.adBadge}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{networkLabel}</span>
        </div>
        {countdown > 0 ? (
          <span className="font-mono-tabular shrink-0 text-xs text-neutral-300">
            {t.monetization.resumeIn} {countdown}s
          </span>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] shrink-0 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 whitespace-nowrap"
          >
            {t.monetization.resumeNow}
          </button>
        )}
      </div>

      <div className="my-auto flex flex-col items-center py-3 text-center w-full">
        {hasLivePlugin ? (
          <div className="w-full max-w-sm">
            <AdNetworkSlot
              network={network}
              config={config}
              variant="feed"
              slotKey={`invideo-pause-${videoId}`}
            />
          </div>
        ) : (
          <div className="w-full max-w-[220px] overflow-hidden rounded-2xl border border-white/15 bg-neutral-900 sm:max-w-[260px]">
            <img
              src={marbleHeroImg}
              alt={networkLabel}
              className="aspect-[4/3] max-h-[24dvh] w-full object-cover"
            />
          </div>
        )}

        <p className="mt-3 text-xs font-semibold tracking-wider text-neutral-400">{networkLabel}</p>
        <h3 className="mt-1 max-w-[280px] font-display text-base font-semibold leading-snug text-white sm:text-lg">
          {config.custom_plugin.fallback_title}
        </h3>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <a
            href={safeUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              e.stopPropagation();
              onClickCta();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-200 whitespace-nowrap"
          >
            <span>{config.custom_plugin.fallback_cta || t.monetization.learnMore}</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          {countdown === 0 && (
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-white/25 px-4 py-2.5 text-xs font-medium text-white hover:bg-white/10 whitespace-nowrap"
            >
              {t.monetization.resumeNow}
            </button>
          )}
        </div>
      </div>

      <div className="text-center text-[11px] text-neutral-500">{t.monetization.inVideoPauseNotice}</div>
    </div>
  );
};
