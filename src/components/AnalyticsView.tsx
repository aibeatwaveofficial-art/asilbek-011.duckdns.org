import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  DollarSign,
  Download,
  Eye,
  Film,
  Heart,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Share2,
  TrendingUp,
} from 'lucide-react';
import type { TranslationDict } from '../i18n/translations';
import { api } from '../lib/api';
import type {
  AnalyticsOverview,
  AnalyticsRange,
  AnalyticsScope,
  UserPublic,
} from '../types/gios';

interface AnalyticsViewProps {
  currentUser: UserPublic | null;
  t: TranslationDict;
  onOpenMonetization: () => void;
  onOpenUpload: () => void;
  onNotify?: (msg: string) => void;
}

type TrendMetric = 'views' | 'interactions' | 'revenue';
type SortKey = 'views' | 'engagement' | 'likes' | 'revenue';

function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.round(n));
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  currentUser,
  t,
  onOpenMonetization,
  onOpenUpload,
  onNotify,
}) => {
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [scope, setScope] = useState<AnalyticsScope>('all');
  const [data, setData] = useState<AnalyticsOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [trendMetric, setTrendMetric] = useState<TrendMetric>('views');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredBucket, setHoveredBucket] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('views');

  // Fall back to 'all' if user signs out while on 'mine'
  useEffect(() => {
    if (!currentUser && scope === 'mine') {
      setScope('all');
    }
  }, [currentUser, scope]);

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getAnalytics(range, scope);
      setData(res);
      setHoveredIdx(res.trend_points.length > 0 ? res.trend_points.length - 1 : null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [range, scope]);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  const sortedVideos = useMemo(() => {
    if (!data) return [];
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? data.top_videos.filter(
          (v) =>
            v.title.toLowerCase().includes(q) ||
            v.author_username.toLowerCase().includes(q) ||
            v.topic.toLowerCase().includes(q),
        )
      : data.top_videos;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'engagement') return b.engagement_rate_pct - a.engagement_rate_pct;
      if (sortBy === 'likes') return b.likes_count - a.likes_count;
      if (sortBy === 'revenue') return b.estimated_revenue_usd - a.estimated_revenue_usd;
      return b.views_count - a.views_count;
    });
  }, [data, searchQuery, sortBy]);

  const handleExportCsv = () => {
    if (!data) return;
    const headers = [
      'video_id',
      'title',
      'author',
      'topic',
      'language',
      'views',
      'likes',
      'comments',
      'shares',
      'engagement_rate_pct',
      'estimated_revenue_usd',
    ];
    const escapeCsv = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = data.top_videos.map((v) =>
      [
        v.video_id,
        v.title,
        v.author_username,
        v.topic,
        v.language,
        v.views_count,
        v.likes_count,
        v.comments_count,
        v.shares_count,
        v.engagement_rate_pct,
        v.estimated_revenue_usd.toFixed(2),
      ]
        .map(escapeCsv)
        .join(','),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gios-analytics-${data.scope}-${data.range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.(t.analytics.exportedCsv);
  };

  // SVG Chart Geometry
  const chartPoints = data?.trend_points ?? [];
  const svgW = 760;
  const svgH = 230;
  const padL = 52;
  const padR = 18;
  const padT = 18;
  const padB = 30;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;

  const getMetricValue = (pt: (typeof chartPoints)[number]): number => {
    if (trendMetric === 'interactions') return pt.interactions;
    if (trendMetric === 'revenue') return pt.revenue_usd;
    return pt.views;
  };

  const maxMetricVal = useMemo(() => {
    if (chartPoints.length === 0) return 10;
    const rawMax = Math.max(...chartPoints.map(getMetricValue), 0);
    if (rawMax <= 0) return trendMetric === 'revenue' ? 1 : 10;
    return rawMax * 1.15;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartPoints, trendMetric]);

  const coords = useMemo(() => {
    if (chartPoints.length === 0) return [];
    return chartPoints.map((pt, idx) => {
      const x =
        chartPoints.length === 1
          ? padL + innerW / 2
          : padL + (idx / (chartPoints.length - 1)) * innerW;
      const val = getMetricValue(pt);
      const y = padT + innerH - (val / maxMetricVal) * innerH;
      return { x, y, val, pt, idx };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chartPoints, trendMetric, maxMetricVal]);

  const linePath = useMemo(() => {
    if (coords.length === 0) return '';
    return coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  }, [coords]);

  const areaPath = useMemo(() => {
    if (coords.length === 0) return '';
    const baseY = padT + innerH;
    const first = coords[0];
    const last = coords[coords.length - 1];
    return `${linePath} L ${last.x.toFixed(1)} ${baseY} L ${first.x.toFixed(1)} ${baseY} Z`;
  }, [coords, linePath, innerH]);

  const activePoint =
    hoveredIdx !== null && chartPoints[hoveredIdx]
      ? chartPoints[hoveredIdx]
      : chartPoints[chartPoints.length - 1];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-24 md:px-8 md:py-10 space-y-6">
      {/* Studio Header & Controls */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-hairline)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)]">
            <TrendingUp className="h-3.5 w-3.5" />
            <span>GIO.S Studio</span>
            <span aria-hidden="true">/</span>
            <span>{t.nav.analytics}</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-balance">
            {t.analytics.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t.analytics.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Studio Quick Switcher (Analytics / Monetization) */}
          <div className="flex items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
            <button
              type="button"
              className="rounded-lg bg-[var(--accent-ink)] px-3 py-1.5 font-medium text-[var(--accent-contrast)] whitespace-nowrap shrink-0"
            >
              {t.analytics.openAnalytics}
            </button>
            <button
              type="button"
              onClick={onOpenMonetization}
              className="rounded-lg px-3 py-1.5 font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-ink)] whitespace-nowrap shrink-0"
            >
              {t.analytics.openMonetization}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || data.top_videos.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-medium transition-colors hover:border-[var(--text-ink)] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.analytics.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Filter & Timeframe Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
          <button
            type="button"
            onClick={() => setScope('all')}
            className={`rounded-lg px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
              scope === 'all'
                ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
            }`}
          >
            {t.analytics.scopeAll}
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => setScope('mine')}
              className={`rounded-lg px-3 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
                scope === 'mine'
                  ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
              }`}
            >
              {t.analytics.scopeMine}
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
            {(
              [
                { id: '7d', label: t.analytics.range7d },
                { id: '30d', label: t.analytics.range30d },
                { id: 'all', label: t.analytics.rangeAll },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`rounded-lg px-3 py-1.5 font-mono-tabular font-medium transition-colors whitespace-nowrap shrink-0 ${
                  range === opt.id
                    ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void fetchAnalytics()}
            aria-label={t.google.refresh}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--text-ink)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 animate-pulse"
              />
            ))}
          </div>
          <div className="h-72 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] animate-pulse" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 text-center space-y-3">
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          <button
            type="button"
            onClick={() => void fetchAnalytics()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-ink)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{t.google.refresh}</span>
          </button>
        </div>
      ) : !data || data.summary.video_count === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-10 text-center space-y-4">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
            <TrendingUp className="h-5 w-5 text-[var(--text-muted)]" />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold">{t.analytics.emptyTitle}</h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-[var(--text-muted)]">{t.analytics.emptyDesc}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-ink)] px-4 py-2.5 text-xs font-semibold text-[var(--accent-contrast)]"
            >
              <Plus className="h-4 w-4" />
              <span>{t.analytics.uploadFirstBtn}</span>
            </button>
            {scope === 'mine' && (
              <button
                type="button"
                onClick={() => setScope('all')}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-medium"
              >
                {t.analytics.scopeAll}
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 4-Column KPI Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.analytics.kpiViews}</span>
              </div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
                {data.summary.total_views.toLocaleString()}
              </div>
              <div className="mt-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                {data.summary.video_count} {t.analytics.kpiVideosCount} · {data.summary.avg_duration_sec}s avg
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <TrendingUp className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.analytics.kpiEngagementRate}</span>
              </div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
                {data.summary.engagement_rate_pct.toFixed(2)}%
              </div>
              <div className="mt-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                {data.summary.total_likes.toLocaleString()} {t.feed.likes.toLowerCase()}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Heart className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.analytics.kpiInteractions}</span>
              </div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
                {data.summary.total_interactions.toLocaleString()}
              </div>
              <div className="mt-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                {data.summary.total_comments} {t.feed.comments.toLowerCase()} · {data.summary.total_shares}{' '}
                {t.feed.shares.toLowerCase()}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <DollarSign className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{t.analytics.kpiRevenue}</span>
              </div>
              <div className="mt-1.5 font-mono-tabular text-2xl font-semibold">
                ${data.summary.estimated_revenue_usd.toFixed(2)}
              </div>
              <div className="mt-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                {data.summary.ad_impressions.toLocaleString()} impr · CTR {data.summary.ctr_pct.toFixed(2)}%
              </div>
            </div>
          </div>

          {/* Primary Interactive Trajectory SVG Chart */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-semibold">{t.analytics.trendTitle}</h2>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">{t.analytics.trendSubtitle}</p>
              </div>

              <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs self-start sm:self-auto">
                {(
                  [
                    { id: 'views', label: t.analytics.metricViews },
                    { id: 'interactions', label: t.analytics.metricInteractions },
                    { id: 'revenue', label: t.analytics.metricRevenue },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTrendMetric(m.id)}
                    className={`rounded-lg px-2.5 py-1.5 font-medium transition-colors whitespace-nowrap shrink-0 ${
                      trendMetric === m.id
                        ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Scrub Readout Strip */}
            {activePoint && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-hairline)] py-2.5 text-xs">
                <div className="font-mono-tabular font-semibold">{activePoint.date}</div>
                <div className="flex flex-wrap items-center gap-4 font-mono-tabular text-[var(--text-muted)]">
                  <span>
                    {t.analytics.metricViews}:{' '}
                    <strong className="text-[var(--text-ink)]">{activePoint.views.toLocaleString()}</strong>
                  </span>
                  <span>
                    {t.analytics.metricInteractions}:{' '}
                    <strong className="text-[var(--text-ink)]">{activePoint.interactions.toLocaleString()}</strong>
                  </span>
                  <span>
                    {t.analytics.metricRevenue}:{' '}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      ${activePoint.revenue_usd.toFixed(2)}
                    </strong>
                  </span>
                </div>
              </div>
            )}

            {/* Responsive Interactive SVG Line + Area Chart */}
            <div className="mt-3 w-full overflow-hidden">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                className="h-56 w-full select-none overflow-visible"
                role="img"
                aria-label={t.analytics.trendTitle}
              >
                <defs>
                  <linearGradient id="giosChartArea" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={trendMetric === 'revenue' ? '#16A34A' : 'currentColor'}
                      stopOpacity="0.22"
                    />
                    <stop
                      offset="100%"
                      stopColor={trendMetric === 'revenue' ? '#16A34A' : 'currentColor'}
                      stopOpacity="0.01"
                    />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines & Y-Axis Ticks */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padT + innerH * (1 - ratio);
                  const val = maxMetricVal * ratio;
                  const label =
                    trendMetric === 'revenue' ? `$${val.toFixed(val < 10 ? 2 : 0)}` : formatCompact(val);
                  return (
                    <g key={ratio}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="var(--border-hairline)"
                        strokeDasharray={ratio === 0 ? undefined : '3 3'}
                        strokeWidth={1}
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[var(--text-muted)] font-mono-tabular text-[10px]"
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}

                {/* Area Fill */}
                {areaPath && <path d={areaPath} fill="url(#giosChartArea)" />}

                {/* Line Stroke */}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={trendMetric === 'revenue' ? '#16A34A' : 'var(--text-ink)'}
                    strokeWidth={2.25}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                )}

                {/* Vertical Crosshair & Interactive Hover Targets */}
                {coords.map((c) => {
                  const isActive = hoveredIdx === c.idx;
                  const showLabel =
                    coords.length <= 8 ||
                    c.idx === 0 ||
                    c.idx === coords.length - 1 ||
                    c.idx % Math.ceil(coords.length / 6) === 0;
                  const hitW = coords.length > 1 ? innerW / (coords.length - 1) : innerW;

                  return (
                    <g key={c.pt.date}>
                      {isActive && (
                        <line
                          x1={c.x}
                          x2={c.x}
                          y1={padT}
                          y2={padT + innerH}
                          stroke="var(--text-muted)"
                          strokeOpacity={0.45}
                          strokeDasharray="3 3"
                          strokeWidth={1}
                        />
                      )}

                      <circle
                        cx={c.x}
                        cy={c.y}
                        r={isActive ? 5 : 3}
                        fill={isActive ? (trendMetric === 'revenue' ? '#16A34A' : 'var(--text-ink)') : 'var(--bg-elevated)'}
                        stroke={trendMetric === 'revenue' ? '#16A34A' : 'var(--text-ink)'}
                        strokeWidth={2}
                      />

                      {showLabel && (
                        <text
                          x={c.x}
                          y={svgH - 6}
                          textAnchor="middle"
                          className={`font-mono-tabular text-[10px] ${
                            isActive ? 'fill-[var(--text-ink)] font-semibold' : 'fill-[var(--text-muted)]'
                          }`}
                        >
                          {c.pt.label}
                        </text>
                      )}

                      <rect
                        x={c.x - hitW / 2}
                        y={padT}
                        width={hitW}
                        height={innerH + padB}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredIdx(c.idx)}
                        onClick={() => setHoveredIdx(c.idx)}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* 2-Column Analytical Breakdown: Topics/Languages + Retention Curve */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Topic & Language Distribution */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 space-y-5">
              <div>
                <h2 className="font-display text-base font-semibold">{t.analytics.topicBreakdownTitle}</h2>
                <div className="mt-3 space-y-3">
                  {data.topic_breakdown.map((tb) => (
                    <div key={tb.topic} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium truncate">
                            {t.topics[tb.topic as keyof typeof t.topics] ?? tb.topic}
                          </span>
                          <span className="text-[var(--text-muted)] font-mono-tabular">
                            · {tb.video_count} {t.analytics.kpiVideosCount}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 font-mono-tabular shrink-0">
                          <span className="text-[var(--text-muted)]">{tb.engagement_rate_pct}% ER</span>
                          <span className="font-semibold">{tb.views.toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                        <div
                          className="h-full rounded-full bg-[var(--accent-ink)] transition-all duration-300"
                          style={{ width: `${Math.max(4, tb.views_share_pct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-4">
                <h3 className="text-xs font-semibold text-[var(--text-muted)]">{t.analytics.languageReachTitle}</h3>
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {data.language_breakdown.map((lb) => (
                    <div
                      key={lb.language}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-tabular font-semibold uppercase">{lb.language}</span>
                        <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                          {lb.views_share_pct}%
                        </span>
                      </div>
                      <div className="mt-1 font-mono-tabular text-sm font-semibold">
                        {formatCompact(lb.views)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Audience Replay & Retention Curve */}
            <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 flex flex-col justify-between space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-semibold">{t.analytics.retentionTitle}</h2>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{t.analytics.retentionSubtitle}</p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-[11px] text-[var(--text-muted)]">{t.analytics.retentionPeak}</div>
                  <div className="font-mono-tabular text-sm font-semibold">
                    {data.peak_retention_pct_range[0]}%–{data.peak_retention_pct_range[1]}%
                  </div>
                </div>
              </div>

              {/* 20-Segment Interactive Retention Bar Chart */}
              <div>
                <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2 text-xs font-mono-tabular text-[var(--text-muted)]">
                  <span>
                    {hoveredBucket !== null
                      ? `${hoveredBucket * 5}% – ${(hoveredBucket + 1) * 5}%`
                      : '0% – 100%'}
                  </span>
                  <span className="font-semibold text-[var(--text-ink)]">
                    {hoveredBucket !== null
                      ? `${data.retention_curve[hoveredBucket] ?? 0}%`
                      : `${Math.max(...data.retention_curve, 0)}% peak`}
                  </span>
                </div>

                <div className="mt-4 flex h-40 items-end gap-1">
                  {data.retention_curve.map((val, idx) => {
                    const isPeak =
                      idx * 5 >= data.peak_retention_pct_range[0] &&
                      idx * 5 < data.peak_retention_pct_range[1];
                    const isHover = hoveredBucket === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onMouseEnter={() => setHoveredBucket(idx)}
                        onClick={() => setHoveredBucket(idx)}
                        onMouseLeave={() => setHoveredBucket(null)}
                        aria-label={`${idx * 5}%-${(idx + 1) * 5}%: ${val}%`}
                        style={{ height: `${Math.max(12, val)}%` }}
                        className={`flex-1 rounded-t-sm transition-all ${
                          isHover || isPeak
                            ? 'bg-[var(--accent-ink)] opacity-100'
                            : 'bg-[var(--text-ink)] opacity-35 hover:opacity-75'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="mt-2 flex justify-between font-mono-tabular text-[10px] text-[var(--text-muted)]">
                  <span>0%</span>
                  <span>25%</span>
                  <span>50%</span>
                  <span>75%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Top Performing Videos Leaderboard */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2">
                <Film className="h-4 w-4" />
                <h2 className="font-display text-base font-semibold">{t.analytics.leaderboardTitle}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:w-56 sm:flex-initial">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.analytics.searchPlaceholder}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-1.5 pl-8 pr-3 text-xs focus:border-[var(--text-ink)] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 text-xs">
                  <ArrowUpDown className="ml-1.5 h-3 w-3 text-[var(--text-muted)] shrink-0" />
                  {(
                    [
                      { id: 'views', label: t.analytics.sortViews },
                      { id: 'engagement', label: t.analytics.sortEngagement },
                      { id: 'likes', label: t.analytics.sortLikes },
                      { id: 'revenue', label: t.analytics.sortRevenue },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSortBy(s.id)}
                      className={`rounded-lg px-2.5 py-1 font-medium transition-colors whitespace-nowrap shrink-0 ${
                        sortBy === s.id
                          ? 'bg-[var(--accent-ink)] text-[var(--accent-contrast)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-ink)]'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-y border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-muted)]">
                    <th className="py-2.5 pr-3">{t.analytics.colVideo}</th>
                    <th className="py-2.5 px-2 text-right">{t.analytics.colViews}</th>
                    <th className="py-2.5 px-2 text-right">{t.analytics.colLikes}</th>
                    <th className="py-2.5 px-2 text-right">{t.analytics.colComments}</th>
                    <th className="py-2.5 px-2 text-right">{t.analytics.colShares}</th>
                    <th className="py-2.5 px-2 text-right">{t.analytics.colEngagement}</th>
                    <th className="py-2.5 pl-2 text-right">{t.analytics.colRevenue}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {sortedVideos.map((v, idx) => (
                    <tr key={v.video_id} className="transition-colors hover:bg-[var(--bg-surface)]/65">
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-5 shrink-0 font-mono-tabular text-[11px] text-[var(--text-muted)]">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <img
                            src={v.poster_url}
                            alt={v.title}
                            referrerPolicy="no-referrer"
                            className="h-11 w-8 shrink-0 rounded-md border border-[var(--border-hairline)] object-cover bg-neutral-900"
                          />
                          <div className="min-w-0">
                            <div className="max-w-[260px] truncate font-semibold text-[var(--text-ink)]">
                              {v.title}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                              <span className="font-mono-tabular">@{v.author_username}</span>
                              <span aria-hidden="true">·</span>
                              <span>{t.topics[v.topic as keyof typeof t.topics] ?? v.topic}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{v.duration_sec}s</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono-tabular font-semibold">
                        {v.views_count.toLocaleString()}
                      </td>
                      <td className="py-3 px-2 text-right font-mono-tabular">
                        <span className="inline-flex items-center justify-end gap-1">
                          <Heart className="h-3 w-3 text-[var(--text-muted)]" />
                          {v.likes_count.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono-tabular">
                        <span className="inline-flex items-center justify-end gap-1">
                          <MessageCircle className="h-3 w-3 text-[var(--text-muted)]" />
                          {v.comments_count.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono-tabular">
                        <span className="inline-flex items-center justify-end gap-1">
                          <Share2 className="h-3 w-3 text-[var(--text-muted)]" />
                          {v.shares_count.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono-tabular font-semibold">
                        {v.engagement_rate_pct.toFixed(2)}%
                      </td>
                      <td className="py-3 pl-2 text-right font-mono-tabular font-bold text-emerald-700 dark:text-emerald-400">
                        ${v.estimated_revenue_usd.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
