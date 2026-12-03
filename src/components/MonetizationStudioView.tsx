import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Circle,
  Code2,
  DollarSign,
  Eye,
  Film,
  Heart,
  Layers,
  PlugZap,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { api } from '../lib/api';
import type { MonetizationConfig, MonetizationDashboard, UserPublic } from '../types/gios';
import { GoogleSignInButton } from './GoogleSignInButton';

interface MonetizationStudioViewProps {
  currentUser: UserPublic | null;
  t: TranslationDict;
  onConfigUpdated: (config: MonetizationConfig) => void;
  onGoogleLogin: () => Promise<void>;
  onOpenAnalytics?: () => void;
  onNotify?: (msg: string) => void;
}

const INTERVAL_PRESETS = [1, 2, 3, 5, 6, 10, 15];

function extractAdSnippetParams(raw: string): {
  adsenseClient?: string;
  adsenseSlot?: string;
  monetagZone?: string;
  scriptUrl?: string;
} {
  const clientMatch = raw.match(/ca-pub-\d{10,20}/i);
  const slotMatch = raw.match(/data-ad-slot\s*=\s*["']?(\d{6,16})["']?/i);
  const zoneMatch =
    raw.match(/data-zone\s*=\s*["']?(\d{4,12})["']?/i) ||
    raw.match(/\/(?:400|88|tag)\/(\d{4,12})/i);
  const scriptSrcMatch = raw.match(/src\s*=\s*["'](https:\/\/[^"'\s>]+)["']/i);

  return {
    adsenseClient: clientMatch?.[0],
    adsenseSlot: slotMatch?.[1],
    monetagZone: zoneMatch?.[1],
    scriptUrl: scriptSrcMatch?.[1],
  };
}

export const MonetizationStudioView: React.FC<MonetizationStudioViewProps> = ({
  currentUser,
  t,
  onConfigUpdated,
  onGoogleLogin,
  onOpenAnalytics,
  onNotify,
}) => {
  const [dashboard, setDashboard] = useState<MonetizationDashboard | null>(null);
  const [config, setConfig] = useState<MonetizationConfig | null>(null);
  const [videoFilter, setVideoFilter] = useState<'mine' | 'all'>('all');
  const [activeNetworkTab, setActiveNetworkTab] = useState<'adsense' | 'monetag' | 'custom_plugin'>('adsense');
  const [rawSnippetInput, setRawSnippetInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const loadDashboard = async () => {
    try {
      const data = await api.getMonetizationDashboard();
      setDashboard(data);
      setConfig(data.config);
      setRawSnippetInput(data.config.custom_plugin.snippet_html || '');
      if (currentUser && data.videos.some((v) => v.author_id === currentUser.id)) {
        setVideoFilter('mine');
      }
    } catch (err) {
      setError((err as Error).message);
    }
  };

  useEffect(() => {
    void loadDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.id]);

  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!config) return;
    if (!currentUser) {
      setError(t.monetization.signInToSave);
      onNotify?.(t.monetization.signInToSave);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const res = await api.updateMonetizationConfig(config);
      setConfig(res.config);
      setDashboard(res.dashboard);
      onConfigUpdated(res.config);
      onNotify?.(t.monetization.savedToast);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleParseSnippet = () => {
    if (!config || !rawSnippetInput.trim()) return;
    const parsed = extractAdSnippetParams(rawSnippetInput);
    const next = structuredClone(config);

    if (parsed.adsenseClient || parsed.adsenseSlot) {
      next.adsense.enabled = true;
      if (parsed.adsenseClient) next.adsense.client_id = parsed.adsenseClient;
      if (parsed.adsenseSlot) {
        next.adsense.feed_slot_id = parsed.adsenseSlot;
        if (!next.adsense.in_video_slot_id) next.adsense.in_video_slot_id = parsed.adsenseSlot;
      }
      setActiveNetworkTab('adsense');
    } else if (parsed.monetagZone || (parsed.scriptUrl && /monetag|alwingulla|thubanoa|otieu|gloaphoo/i.test(parsed.scriptUrl))) {
      next.monetag.enabled = true;
      if (parsed.monetagZone) next.monetag.zone_id = parsed.monetagZone;
      if (parsed.scriptUrl) next.monetag.script_url = parsed.scriptUrl;
      setActiveNetworkTab('monetag');
    } else {
      next.custom_plugin.enabled = true;
      if (parsed.scriptUrl) next.custom_plugin.script_url = parsed.scriptUrl;
      next.custom_plugin.snippet_html = rawSnippetInput.trim();
      setActiveNetworkTab('custom_plugin');
    }

    next.custom_plugin.snippet_html = rawSnippetInput.trim();
    setConfig(next);
    onNotify?.(t.monetization.snippetParsedToast);
  };

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    setError('');
    try {
      await onGoogleLogin();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSigningIn(false);
    }
  };

  if (!dashboard || !config) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-10 text-sm text-[var(--text-muted)]">
        {t.common.loading}
      </div>
    );
  }

  const { summary, videos } = dashboard;
  const visibleVideos =
    videoFilter === 'mine' && currentUser ? videos.filter((v) => v.author_id === currentUser.id) : videos;

  const isMonetized = config.ads_enabled && summary.connected_networks.length > 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-24 md:px-8 md:py-10 space-y-6">
      {/* YouTube Studio Style Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">
              {t.monetization.studioTitle}
            </h1>
            <span
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${
                isMonetized
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
              }`}
            >
              <DollarSign className="h-3 w-3" />
              {isMonetized ? t.monetization.statusActive : t.monetization.statusPending}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">{t.monetization.studioSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          {onOpenAnalytics && (
            <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
              <button
                type="button"
                onClick={onOpenAnalytics}
                className="rounded-lg px-3 py-1.5 font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-ink)] whitespace-nowrap shrink-0"
              >
                {t.analytics.openAnalytics}
              </button>
              <button
                type="button"
                className="rounded-lg bg-[var(--accent-ink)] px-3 py-1.5 font-medium text-[var(--accent-contrast)] whitespace-nowrap shrink-0"
              >
                {t.analytics.openMonetization}
              </button>
            </div>
          )}
          <span className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 font-mono-tabular">
            {t.monetization.everyNShort.replace('{n}', String(config.feed_interval))}
          </span>
        </div>
      </div>

      {/* KPI Summary Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Eye className="h-3.5 w-3.5" />
            <span>{t.monetization.totalViews}</span>
          </div>
          <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
            {summary.total_views.toLocaleString()}
          </div>
          {currentUser && (
            <div className="mt-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
              {t.monetization.myVideosTab}: {summary.user_views.toLocaleString()}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <DollarSign className="h-3.5 w-3.5" />
            <span>{t.monetization.estimatedRevenue}</span>
          </div>
          <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
            ${summary.estimated_revenue_usd.toFixed(2)}
          </div>
          {currentUser && (
            <div className="mt-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
              {t.monetization.myVideosTab}: ${summary.user_revenue_usd.toFixed(2)}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>{t.monetization.rpmLabel}</span>
          </div>
          <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
            ${summary.estimated_rpm_usd.toFixed(2)}
          </div>
          <div className="mt-1 text-[11px] text-[var(--text-muted)]">
            {summary.eligible_videos}/{summary.total_videos} {t.monetization.eligibleBadge.toLowerCase()}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
          <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
            <Layers className="h-3.5 w-3.5" />
            <span>{t.monetization.adImpressionsCtr}</span>
          </div>
          <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
            {summary.total_ad_impressions.toLocaleString()}
          </div>
          <div className="mt-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
            CTR: {summary.ctr_pct.toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Monetization Eligibility Checklist (YouTube Studio Earn style) */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            <h2 className="font-display text-base font-semibold">{t.monetization.eligibilityTitle}</h2>
          </div>
          {!currentUser && (
            <GoogleSignInButton onClick={handleGoogleSignIn} disabled={signingIn} />
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {[
            { ok: Boolean(currentUser), label: t.monetization.eligibilityAccount },
            {
              ok: currentUser ? summary.user_videos > 0 : summary.total_videos > 0,
              label: t.monetization.eligibilityVideos,
            },
            { ok: true, label: t.monetization.eligibilityAntiAbuse },
            { ok: summary.connected_networks.length > 0, label: t.monetization.eligibilityNetwork },
          ].map((item, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs"
            >
              {item.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              )}
              <span className={item.ok ? 'font-medium text-[var(--text-ink)]' : 'text-[var(--text-muted)]'}>
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Per-Video Revenue & Views Analytics Table */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4" />
            <h2 className="font-display text-base font-semibold">{t.monetization.videosTableTitle}</h2>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
            {currentUser && (
              <button
                type="button"
                onClick={() => setVideoFilter('mine')}
                className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                  videoFilter === 'mine'
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {t.monetization.myVideosTab} ({summary.user_videos})
              </button>
            )}
            <button
              type="button"
              onClick={() => setVideoFilter('all')}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors ${
                videoFilter === 'all' || !currentUser
                  ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {t.monetization.allVideosTab} ({summary.total_videos})
            </button>
          </div>
        </div>

        {visibleVideos.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center text-xs text-[var(--text-muted)]">
            {t.monetization.noMyVideos}
          </p>
        ) : (
          <div className="mt-4 divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
            {visibleVideos.map((v) => (
              <div key={v.video_id} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={v.poster_url}
                    alt={v.title}
                    className="h-14 w-10 shrink-0 rounded-lg border border-[var(--border-hairline)] object-cover bg-neutral-900"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[var(--text-ink)]">{v.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span className="font-mono-tabular">@{v.author_username}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.topics[v.topic as keyof typeof t.topics] ?? v.topic}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                          v.eligible
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-[var(--bg-surface)] text-[var(--text-muted)]'
                        }`}
                      >
                        {v.eligible ? t.monetization.eligibleBadge : t.monetization.reviewBadge}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 sm:flex sm:items-center sm:gap-5 text-xs">
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">{t.monetization.colViews}</div>
                    <div className="mt-0.5 flex items-center gap-1 font-mono-tabular font-semibold">
                      <Eye className="h-3 w-3 text-[var(--text-muted)]" />
                      {v.views_count.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">{t.monetization.colLikes}</div>
                    <div className="mt-0.5 flex items-center gap-1 font-mono-tabular font-semibold">
                      <Heart className="h-3 w-3 text-[var(--text-muted)]" />
                      {v.likes_count.toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--text-muted)]">{t.monetization.colImpressions}</div>
                    <div className="mt-0.5 font-mono-tabular font-semibold">{v.ad_impressions.toLocaleString()}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-[var(--text-muted)]">{t.monetization.colRevenue}</div>
                    <div className="mt-0.5 font-mono-tabular text-sm font-bold text-emerald-700 dark:text-emerald-400">
                      ${v.estimated_revenue_usd.toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Ad Pacing (Every N Videos) + Ad Networks / Plugins Configuration */}
      <form onSubmit={handleSaveConfig} className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Left: Feed N-Video Interval & In-Video Slot Controls */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold">{t.monetization.pacingTitle}</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t.monetization.pacingSubtitle}</p>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium">
            <span>{t.monetization.enableAdsToggle}</span>
            <input
              type="checkbox"
              checked={config.ads_enabled}
              onChange={(e) => setConfig({ ...config, ads_enabled: e.target.checked })}
              className="h-4 w-4 accent-[var(--text-ink)]"
            />
          </label>

          {/* Feed Interval Presets: 1, 2, 3, 5, 6, 10, 15 + custom */}
          <div>
            <div className="flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
              <span>{t.monetization.feedIntervalLabel}</span>
              <span className="font-mono-tabular font-semibold text-[var(--text-ink)]">
                {config.feed_interval}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {INTERVAL_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setConfig({ ...config, feed_interval: n })}
                  className={`min-w-[42px] rounded-xl border px-3 py-2 font-mono-tabular text-xs font-semibold transition-colors ${
                    config.feed_interval === n
                      ? 'border-[var(--text-ink)] bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                  }`}
                >
                  {n}
                </button>
              ))}
              <input
                type="number"
                min={1}
                max={20}
                value={config.feed_interval}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                  setConfig({ ...config, feed_interval: val });
                }}
                className="w-16 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-2 text-center font-mono-tabular text-xs focus:border-[var(--text-ink)] focus:outline-none"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              {t.monetization.everyNDetail.replace('{n}', String(config.feed_interval))}
            </p>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm font-medium">
            <span>{t.monetization.inVideoToggle}</span>
            <input
              type="checkbox"
              checked={config.in_video_enabled}
              onChange={(e) => setConfig({ ...config, in_video_enabled: e.target.checked })}
              className="h-4 w-4 accent-[var(--text-ink)]"
            />
          </label>

          {config.in_video_enabled && (
            <div>
              <div className="text-xs font-medium text-[var(--text-muted)]">{t.monetization.inVideoModeLabel}</div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, in_video_mode: 'soft_card' })}
                  className={`rounded-xl border py-2.5 px-3 text-xs font-medium ${
                    config.in_video_mode === 'soft_card'
                      ? 'border-[var(--text-ink)] bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }`}
                >
                  {t.monetization.softCard}
                </button>
                <button
                  type="button"
                  onClick={() => setConfig({ ...config, in_video_mode: 'pause_overlay' })}
                  className={`rounded-xl border py-2.5 px-3 text-xs font-medium ${
                    config.in_video_mode === 'pause_overlay'
                      ? 'border-[var(--text-ink)] bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                  }`}
                >
                  {t.monetization.pauseOverlay}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              {t.monetization.rpmInputLabel}
            </label>
            <input
              type="number"
              step="0.05"
              min={0.1}
              max={25}
              value={config.estimated_rpm_usd}
              onChange={(e) =>
                setConfig({
                  ...config,
                  estimated_rpm_usd: Math.max(0.1, Math.min(25, Number(e.target.value) || 1.65)),
                })
              }
              className="mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 font-mono-tabular text-sm focus:border-[var(--text-ink)] focus:outline-none"
            />
          </div>
        </div>

        {/* Right: AdSense, Monetag & Ad Plugin Code Manager */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-4">
          <div>
            <div className="flex items-center gap-2">
              <PlugZap className="h-4 w-4" />
              <h2 className="font-display text-base font-semibold">{t.monetization.pluginsTitle}</h2>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">{t.monetization.pluginsSubtitle}</p>
          </div>

          {/* Network Tabs */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
            {(
              [
                { id: 'adsense', label: t.monetization.adsenseTitle, active: config.adsense.enabled },
                { id: 'monetag', label: t.monetization.monetagTitle, active: config.monetag.enabled },
                { id: 'custom_plugin', label: t.monetization.customPluginTitle, active: config.custom_plugin.enabled },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveNetworkTab(tab.id)}
                className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-[11px] font-medium transition-colors truncate ${
                  activeNetworkTab === tab.id
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    tab.active ? 'bg-emerald-400' : 'bg-neutral-400/50'
                  }`}
                />
                <span className="truncate">{tab.label}</span>
              </button>
            ))}
          </div>

          {activeNetworkTab === 'adsense' && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium">
                <span>{t.monetization.adsenseTitle}</span>
                <input
                  type="checkbox"
                  checked={config.adsense.enabled}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      adsense: { ...config.adsense, enabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[var(--text-ink)]"
                />
              </label>

              <div>
                <label className="block text-xs text-[var(--text-muted)]">{t.monetization.adsenseClientId}</label>
                <input
                  type="text"
                  value={config.adsense.client_id}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      adsense: { ...config.adsense, client_id: e.target.value },
                    })
                  }
                  placeholder="ca-pub-1234567890123456"
                  className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono-tabular text-xs focus:border-[var(--text-ink)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.adsenseFeedSlot}</label>
                  <input
                    type="text"
                    value={config.adsense.feed_slot_id}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        adsense: { ...config.adsense, feed_slot_id: e.target.value.replace(/\D/g, '') },
                      })
                    }
                    placeholder="9041283710"
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tabular text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.adsenseVideoSlot}</label>
                  <input
                    type="text"
                    value={config.adsense.in_video_slot_id}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        adsense: { ...config.adsense, in_video_slot_id: e.target.value.replace(/\D/g, '') },
                      })
                    }
                    placeholder="4419283012"
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tabular text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">{t.monetization.adsenseSnippetHint}</p>
            </div>
          )}

          {activeNetworkTab === 'monetag' && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium">
                <span>{t.monetization.monetagTitle}</span>
                <input
                  type="checkbox"
                  checked={config.monetag.enabled}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      monetag: { ...config.monetag, enabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[var(--text-ink)]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.monetagZoneId}</label>
                  <input
                    type="text"
                    value={config.monetag.zone_id}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        monetag: { ...config.monetag, zone_id: e.target.value.replace(/\D/g, '') },
                      })
                    }
                    placeholder="8492014"
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tabular text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.monetagFormat}</label>
                  <select
                    value={config.monetag.format}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        monetag: {
                          ...config.monetag,
                          format: e.target.value as 'in_page' | 'vignette' | 'banner',
                        },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  >
                    <option value="in_page">In-Page Push</option>
                    <option value="vignette">Vignette</option>
                    <option value="banner">Native Banner</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)]">{t.monetization.monetagScriptUrl}</label>
                <input
                  type="url"
                  value={config.monetag.script_url}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      monetag: { ...config.monetag, script_url: e.target.value },
                    })
                  }
                  placeholder="https://alwingulla.com/88/tag.min.js"
                  className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-mono-tabular text-xs focus:border-[var(--text-ink)] focus:outline-none"
                />
              </div>
            </div>
          )}

          {activeNetworkTab === 'custom_plugin' && (
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-medium">
                <span>{t.monetization.customPluginTitle}</span>
                <input
                  type="checkbox"
                  checked={config.custom_plugin.enabled}
                  onChange={(e) =>
                    setConfig({
                      ...config,
                      custom_plugin: { ...config.custom_plugin, enabled: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-[var(--text-ink)]"
                />
              </label>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.pluginName}</label>
                  <input
                    type="text"
                    value={config.custom_plugin.plugin_name}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        custom_plugin: { ...config.custom_plugin, plugin_name: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.pluginScriptUrl}</label>
                  <input
                    type="url"
                    value={config.custom_plugin.script_url}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        custom_plugin: { ...config.custom_plugin, script_url: e.target.value },
                      })
                    }
                    placeholder="https://cdn.adnetwork.com/slot.js"
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 font-mono-tabular text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.fallbackTitleLabel}</label>
                  <input
                    type="text"
                    value={config.custom_plugin.fallback_title}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        custom_plugin: { ...config.custom_plugin, fallback_title: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)]">{t.monetization.fallbackUrlLabel}</label>
                  <input
                    type="url"
                    value={config.custom_plugin.fallback_url}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        custom_plugin: { ...config.custom_plugin, fallback_url: e.target.value },
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Universal Ad Network Snippet / Code Parser */}
          <div className="border-t border-[var(--border-hairline)] pt-3">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <Code2 className="h-3.5 w-3.5" />
                <span>{t.monetization.pluginCodeLabel}</span>
              </label>
              <button
                type="button"
                onClick={handleParseSnippet}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--text-ink)]"
              >
                <Sparkles className="h-3 w-3" />
                <span>{t.monetization.parseSnippetBtn}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={rawSnippetInput}
              onChange={(e) => {
                setRawSnippetInput(e.target.value);
                setConfig({
                  ...config,
                  custom_plugin: { ...config.custom_plugin, snippet_html: e.target.value },
                });
              }}
              placeholder={t.monetization.pluginCodePlaceholder}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 font-mono-tabular text-[11px] focus:border-[var(--text-ink)] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">{t.monetization.sandboxNote}</p>
          </div>

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

          {!currentUser ? (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 text-center space-y-2.5">
              <p className="text-xs text-[var(--text-muted)]">{t.monetization.signInToSave}</p>
              <div className="flex justify-center">
                <GoogleSignInButton onClick={handleGoogleSignIn} disabled={signingIn} />
              </div>
            </div>
          ) : (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-ink)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90 disabled:opacity-45"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? t.common.loading : t.monetization.saveSettingsBtn}</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
