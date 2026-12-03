import React, { useEffect, useRef } from 'react';
import { ArrowUpRight, DollarSign, Layers } from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import type { FeedAdSlotItem, MonetizationConfig } from '../types/gios';
import sponsorAudioImg from '../assets/images/sponsor_monolith_audio_1796228736823.jpg';
import { AdNetworkSlot } from './AdNetworkSlot';

interface FeedAdSlotCardProps {
  slot: FeedAdSlotItem;
  config: MonetizationConfig;
  isActive: boolean;
  t: TranslationDict;
  onTrack: (eventType: 'impression' | 'click') => void;
  onOpenMonetization: () => void;
}

export const FeedAdSlotCard: React.FC<FeedAdSlotCardProps> = ({
  slot,
  config,
  isActive,
  t,
  onTrack,
  onOpenMonetization,
}) => {
  const impTracked = useRef(false);

  useEffect(() => {
    if (isActive && !impTracked.current) {
      impTracked.current = true;
      onTrack('impression');
    }
  }, [isActive, slot.slot_id, onTrack]);

  const hasLivePlugin =
    (slot.primary_network === 'adsense' &&
      config.adsense.enabled &&
      Boolean(config.adsense.client_id) &&
      Boolean(config.adsense.feed_slot_id || config.adsense.in_video_slot_id)) ||
    (slot.primary_network === 'monetag' &&
      config.monetag.enabled &&
      Boolean(config.monetag.zone_id || config.monetag.script_url)) ||
    (slot.primary_network === 'custom_plugin' &&
      config.custom_plugin.enabled &&
      Boolean(config.custom_plugin.script_url || config.custom_plugin.snippet_html));

  const safeUrl = slot.target_url.startsWith('http') ? slot.target_url : 'https://asilbek-011.duckdns.org';

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-y-auto no-scrollbar bg-[var(--bg-elevated)] text-[var(--text-ink)] marble-vein-surface px-4 pb-4 pt-[calc(3.25rem+env(safe-area-inset-top,0px))] lg:p-6">
      <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2.5 sm:pb-3">
        <div className="flex min-w-0 items-center gap-1.5 text-xs text-[var(--text-muted)]">
          <DollarSign className="h-3.5 w-3.5 shrink-0 text-[var(--text-ink)]" />
          <span className="font-semibold text-[var(--text-ink)] shrink-0">{t.monetization.adBadge}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{slot.label}</span>
        </div>
        <span className="font-mono-tabular shrink-0 text-[11px] text-[var(--text-muted)]">
          #{slot.after_video_index} · {t.monetization.everyNShort.replace('{n}', String(config.feed_interval))}
        </span>
      </div>

      <div className="my-auto flex flex-col py-3">
        {hasLivePlugin ? (
          <AdNetworkSlot
            network={slot.primary_network}
            config={config}
            variant="feed"
            slotKey={slot.slot_id}
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <img
              src={sponsorAudioImg}
              alt={slot.label}
              className="aspect-[16/10] max-h-[30dvh] w-full object-cover sm:aspect-[4/3]"
            />
          </div>
        )}

        <div className="mt-4 flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-muted)]">
          <Layers className="h-3.5 w-3.5" />
          <span>{slot.label}</span>
        </div>

        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[var(--text-ink)] text-balance sm:text-xl">
          {slot.headline}
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
          {t.monetization.feedSlotDesc}
        </p>

        <div className="mt-4 flex flex-col gap-2">
          {hasLivePlugin ? (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onTrack('click')}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
            >
              <span>{slot.cta_label}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                onTrack('click');
                onOpenMonetization();
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
            >
              <span>{t.monetization.configureNetworksBtn}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="border-t border-[var(--border-hairline)] pt-2.5 text-center text-[11px] text-[var(--text-muted)] sm:pt-3 sm:text-xs">
        {t.monetization.feedSlotFooter}
      </div>
    </div>
  );
};
