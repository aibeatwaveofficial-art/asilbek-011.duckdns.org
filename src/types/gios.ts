export type LanguageCode = 'uz' | 'kg' | 'ru' | 'en';

export type EditionMode = 'open_source' | 'commercial';

export type MidrollMode = 'soft_card' | 'pause_overlay';

export type AdNetworkType = 'adsense' | 'monetag' | 'custom_plugin';

export interface UserPublic {
  id: string;
  username: string;
  display_name: string;
  email?: string;
  firebase_uid?: string;
  role: 'viewer' | 'creator' | 'sponsor' | 'admin';
  bio: string;
  created_at: string;
  username_history: Array<{
    old_username: string;
    new_username: string;
    changed_at: string;
  }>;
}

export interface ApiKeyRecord {
  id: string;
  name: string;
  prefix: string;
  edition_tier: EditionMode;
  scopes: string[];
  created_at: string;
  revoked_at: string | null;
}

export interface VideoInspectReport {
  video_id: string;
  container: string;
  video_codec: string;
  resolution: string;
  fps: number;
  bitrate_kbps: number;
  audio_codec: string;
  loudness_lufs: number;
  scenes: Array<{ index: number; start_sec: number; end_sec: number; label: string }>;
  thumb_path: string;
  report_path: string;
}

export interface VideoItem {
  type: 'video';
  video_id: string;
  author_id: string;
  author_username: string;
  author_display_name: string;
  title: string;
  caption: string;
  topic: string;
  language?: LanguageCode;
  hashtags?: string[];
  poster_url: string;
  video_url?: string;
  motion_preset: 'zoom_slow' | 'pan_up' | 'pan_right' | 'breath' | 'tilt_left' | 'drift';
  duration_sec: number;
  views_count: number;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  ad_impressions?: number;
  ad_clicks?: number;
  liked_by_me: boolean;
  most_replayed_start_sec: number;
  most_replayed_end_sec: number;
  heatmap_buckets: number[];
  inspect_report: VideoInspectReport;
  created_at: string;
}

export interface AdSensePluginConfig {
  enabled: boolean;
  client_id: string; // e.g. ca-pub-1234567890123456
  feed_slot_id: string; // numeric slot id
  in_video_slot_id: string;
}

export interface MonetagPluginConfig {
  enabled: boolean;
  zone_id: string; // numeric zone id
  script_url: string; // validated https:// script URL
  format: 'in_page' | 'vignette' | 'banner';
}

export interface CustomAdPluginConfig {
  enabled: boolean;
  plugin_name: string;
  script_url: string; // validated https:// script URL
  snippet_html: string; // sanitized sandboxed ad snippet (safe tags + https links only)
  fallback_title: string;
  fallback_cta: string;
  fallback_url: string;
}

export interface MonetizationConfig {
  ads_enabled: boolean;
  feed_interval: number; // 1..20 (e.g. 1, 2, 3, 5, 6, 10, 15)
  in_video_enabled: boolean;
  in_video_mode: MidrollMode;
  in_video_trigger_pct: number; // e.g. 50
  estimated_rpm_usd: number;
  adsense: AdSensePluginConfig;
  monetag: MonetagPluginConfig;
  custom_plugin: CustomAdPluginConfig;
  updated_at: string;
}

export interface FeedAdSlotItem {
  type: 'ad_slot';
  slot_id: string;
  after_video_index: number;
  primary_network: AdNetworkType;
  label: string;
  headline: string;
  cta_label: string;
  target_url: string;
}

export interface SponsorCampaign {
  id: string;
  brand_name: string;
  headline: string;
  body_copy: string;
  cta_label: string;
  target_url: string;
  visual_url: string;
  placement: 'feed_card' | 'midroll';
  midroll_mode: MidrollMode;
  status: 'active' | 'paused';
  impressions: number;
  clicks: number;
  midroll_completes: number;
  created_at: string;
}

export type FeedEntry = VideoItem | FeedAdSlotItem;

export interface VideoMonetizationRow {
  video_id: string;
  author_id: string;
  author_username: string;
  title: string;
  topic: string;
  poster_url: string;
  views_count: number;
  likes_count: number;
  comments_count: number;
  ad_impressions: number;
  ad_clicks: number;
  rpm_usd: number;
  estimated_revenue_usd: number;
  eligible: boolean;
  created_at: string;
}

export interface MonetizationSummary {
  total_views: number;
  user_views: number;
  total_ad_impressions: number;
  total_ad_clicks: number;
  ctr_pct: number;
  estimated_rpm_usd: number;
  estimated_revenue_usd: number;
  user_revenue_usd: number;
  total_videos: number;
  user_videos: number;
  eligible_videos: number;
  connected_networks: AdNetworkType[];
}

export interface MonetizationDashboard {
  config: MonetizationConfig;
  summary: MonetizationSummary;
  videos: VideoMonetizationRow[];
}

export interface CommentItem {
  id: string;
  video_id: string;
  user_id: string;
  username: string;
  body: string;
  created_at: string;
}

export interface BlueprintFile {
  id: string;
  title: string;
  path: string;
  language: string;
  content: string;
}

export type AnalyticsRange = '7d' | '30d' | 'all';
export type AnalyticsScope = 'all' | 'mine';

export interface AnalyticsTrendPoint {
  date: string;
  label: string;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  interactions: number;
  revenue_usd: number;
}

export interface AnalyticsTopicBreakdown {
  topic: string;
  video_count: number;
  views: number;
  likes: number;
  interactions: number;
  engagement_rate_pct: number;
  views_share_pct: number;
}

export interface AnalyticsLanguageBreakdown {
  language: LanguageCode;
  video_count: number;
  views: number;
  views_share_pct: number;
}

export interface AnalyticsVideoMetric {
  video_id: string;
  author_id: string;
  author_username: string;
  title: string;
  topic: string;
  language: LanguageCode;
  poster_url: string;
  duration_sec: number;
  views_count: number;
  likes_count: number;
  comments_count: number;
  shares_count: number;
  interactions: number;
  engagement_rate_pct: number;
  estimated_revenue_usd: number;
  most_replayed_start_sec: number;
  most_replayed_end_sec: number;
  created_at: string;
}

export interface AnalyticsOverview {
  scope: AnalyticsScope;
  range: AnalyticsRange;
  summary: {
    video_count: number;
    total_views: number;
    total_likes: number;
    total_comments: number;
    total_shares: number;
    total_interactions: number;
    engagement_rate_pct: number;
    estimated_revenue_usd: number;
    ad_impressions: number;
    ctr_pct: number;
    avg_duration_sec: number;
  };
  trend_points: AnalyticsTrendPoint[];
  topic_breakdown: AnalyticsTopicBreakdown[];
  language_breakdown: AnalyticsLanguageBreakdown[];
  retention_curve: number[];
  peak_retention_pct_range: [number, number];
  top_videos: AnalyticsVideoMetric[];
}
