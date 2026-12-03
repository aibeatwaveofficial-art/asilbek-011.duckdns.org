import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AdNetworkType,
  AnalyticsLanguageBreakdown,
  AnalyticsOverview,
  AnalyticsRange,
  AnalyticsScope,
  AnalyticsTopicBreakdown,
  AnalyticsTrendPoint,
  AnalyticsVideoMetric,
  ApiKeyRecord,
  CommentItem,
  EditionMode,
  FeedAdSlotItem,
  FeedEntry,
  LanguageCode,
  MidrollMode,
  MonetizationConfig,
  MonetizationDashboard,
  SponsorCampaign,
  UserPublic,
  VideoItem,
  VideoMonetizationRow,
} from '../src/types/gios.ts';

interface StoredUser extends UserPublic {
  password_hash: string | null;
}

interface StoredApiKey extends ApiKeyRecord {
  user_id: string;
  key_hash: string;
}

interface StoredVideo extends Omit<VideoItem, 'type' | 'liked_by_me'> {}

interface ViewRecord {
  key: string;
  video_id: string;
  expires_at: number;
}

interface DatabaseSchema {
  users: StoredUser[];
  videos: StoredVideo[];
  likes: Array<{ user_id: string; video_id: string; created_at: string }>;
  comments: CommentItem[];
  shares: Array<{ id: string; video_id: string; user_id: string | null; channel: string; created_at: string }>;
  api_keys: StoredApiKey[];
  campaigns: SponsorCampaign[];
  view_records: ViewRecord[];
  monetization: MonetizationConfig;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'gios-db.json');

function loadOrCreatePepper(): string {
  const fromEnv = process.env.GIO_API_KEY_PEPPER?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  const pepperFile = path.join(DATA_DIR, '.api-key-pepper');
  try {
    if (fs.existsSync(pepperFile)) {
      const saved = fs.readFileSync(pepperFile, 'utf-8').trim();
      if (saved.length >= 32) return saved;
    }
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(pepperFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const API_KEY_PEPPER = loadOrCreatePepper();

// Persistent 24h anti-abuse view window + per-session seen tracker
const sessionSeenVideos = new Map<string, Set<string>>();
const VIEW_COOLDOWN_MS = 24 * 60 * 60 * 1000;

function createDefaultMonetizationConfig(): MonetizationConfig {
  return {
    ads_enabled: true,
    feed_interval: 3,
    in_video_enabled: true,
    in_video_mode: 'soft_card',
    in_video_trigger_pct: 50,
    estimated_rpm_usd: 1.65,
    adsense: {
      enabled: false,
      client_id: '',
      feed_slot_id: '',
      in_video_slot_id: '',
    },
    monetag: {
      enabled: false,
      zone_id: '',
      script_url: '',
      format: 'in_page',
    },
    custom_plugin: {
      enabled: true,
      plugin_name: 'GIO.S Native Ad Slot',
      script_url: '',
      snippet_html: '',
      fallback_title: 'GIO.S Monetization Slot — AdSense / Monetag / Partner Ready',
      fallback_cta: 'Monetizatsiyani sozlash',
      fallback_url: 'https://asilbek-011.duckdns.org',
    },
    updated_at: new Date().toISOString(),
  };
}

function createSeedData(): DatabaseSchema {
  const now = Date.now();
  const iso = (offsetMin: number) => new Date(now - offsetMin * 60_000).toISOString();

  const users: StoredUser[] = [
    {
      id: 'usr_90a4c1e2-7b11-4d88-901a-100000000001',
      username: 'aziz.kadyrov',
      display_name: 'Aziz Kadyrov',
      role: 'creator',
      bio: 'Brutalist spaces, quiet shadow studies & 9:16 monochrome cinema.',
      created_at: iso(14400),
      username_history: [],
      password_hash: null,
    },
    {
      id: 'usr_90a4c1e2-7b11-4d88-901a-100000000002',
      username: 'malika.ceramics',
      display_name: 'Malika Atelier',
      role: 'creator',
      bio: 'Hand-thrown stoneware & silent studio rituals.',
      created_at: iso(12200),
      username_history: [],
      password_hash: null,
    },
    {
      id: 'usr_90a4c1e2-7b11-4d88-901a-100000000003',
      username: 'bekzat.ala.too',
      display_name: 'Bekzat Alpine',
      role: 'creator',
      bio: 'High-altitude mist across Tien Shan ridges.',
      created_at: iso(9800),
      username_history: [],
      password_hash: null,
    },
    {
      id: 'usr_90a4c1e2-7b11-4d88-901a-100000000004',
      username: 'tashkent.roast',
      display_name: 'Qora Filter Lab',
      role: 'creator',
      bio: 'Pour-over extraction physics on travertine stone.',
      created_at: iso(7400),
      username_history: [],
      password_hash: null,
    },
  ];

  const videos: StoredVideo[] = [
    {
      video_id: 'vid_1001_spiral_concrete',
      author_id: users[0].id,
      author_username: users[0].username,
      author_display_name: users[0].display_name,
      title: 'Spiral Light Study — Concrete Rotunda',
      caption: 'Natural zenith illumination moving across brutalist geometry at 60fps.',
      topic: 'architecture',
      language: 'uz',
      hashtags: ['#memor', '#minimal', '#toshkent'],
      poster_url: '/src/assets/images/video_poster_architecture_1796228735212.jpg',
      motion_preset: 'zoom_slow',
      duration_sec: 28,
      views_count: 14820,
      likes_count: 1294,
      comments_count: 2,
      shares_count: 184,
      most_replayed_start_sec: 12.6,
      most_replayed_end_sec: 16.8,
      heatmap_buckets: [18, 22, 26, 30, 35, 42, 48, 60, 74, 96, 100, 92, 65, 50, 44, 38, 32, 28, 24, 20],
      inspect_report: {
        video_id: 'vid_1001_spiral_concrete',
        container: 'mp4',
        video_codec: 'hevc',
        resolution: '1080x1920',
        fps: 60,
        bitrate_kbps: 5400,
        audio_codec: 'aac',
        loudness_lufs: -14.2,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 9.4, label: 'Base Stairwell' },
          { index: 2, start_sec: 9.4, end_sec: 19.2, label: 'Zenith Oculus Peak' },
          { index: 3, start_sec: 19.2, end_sec: 28.0, label: 'Silhouette Ascent' },
        ],
        thumb_path: '/media/vid_1001_spiral_concrete/thumb.jpg',
        report_path: '/media/vid_1001_spiral_concrete/report.json',
      },
      created_at: iso(120),
    },
    {
      video_id: 'vid_1002_obsidian_clay',
      author_id: users[1].id,
      author_username: users[1].username,
      author_display_name: users[1].display_name,
      title: 'Obsidian Clay — Wheel Throwing Rhythm',
      caption: 'Raw basalt stoneware centered in a single silent breath.',
      topic: 'craft',
      language: 'uz',
      hashtags: ['#kulolchilik', '#sopol', '#sanat'],
      poster_url: '/src/assets/images/video_poster_ceramic_1796228735607.jpg',
      motion_preset: 'pan_up',
      duration_sec: 24,
      views_count: 9310,
      likes_count: 842,
      comments_count: 1,
      shares_count: 96,
      most_replayed_start_sec: 8.4,
      most_replayed_end_sec: 12.0,
      heatmap_buckets: [24, 28, 34, 41, 56, 72, 88, 100, 94, 78, 55, 48, 42, 39, 34, 30, 26, 22, 19, 15],
      inspect_report: {
        video_id: 'vid_1002_obsidian_clay',
        container: 'mp4',
        video_codec: 'h264',
        resolution: '1080x1920',
        fps: 30,
        bitrate_kbps: 4120,
        audio_codec: 'aac',
        loudness_lufs: -16.0,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 7.5, label: 'Centering Clay' },
          { index: 2, start_sec: 7.5, end_sec: 16.0, label: 'Rim Shaping' },
          { index: 3, start_sec: 16.0, end_sec: 24.0, label: 'Matte Finish' },
        ],
        thumb_path: '/media/vid_1002_obsidian_clay/thumb.jpg',
        report_path: '/media/vid_1002_obsidian_clay/report.json',
      },
      created_at: iso(180),
    },
    {
      video_id: 'vid_1003_tienshan_mist',
      author_id: users[2].id,
      author_username: users[2].username,
      author_display_name: users[2].display_name,
      title: 'Ala-Too Dawn — Cloud Sea at 3,800m',
      caption: 'Morning mist parting over basalt ridges in Kyrgyzstan.',
      topic: 'nature',
      language: 'kg',
      hashtags: ['#alatoo', '#tabiat', '#tienshan'],
      poster_url: '/src/assets/images/video_poster_alpine_1796228735598.jpg',
      motion_preset: 'pan_right',
      duration_sec: 32,
      views_count: 22490,
      likes_count: 2180,
      comments_count: 1,
      shares_count: 312,
      most_replayed_start_sec: 17.6,
      most_replayed_end_sec: 22.4,
      heatmap_buckets: [20, 25, 29, 31, 38, 42, 46, 52, 58, 66, 79, 95, 100, 91, 74, 58, 45, 36, 28, 22],
      inspect_report: {
        video_id: 'vid_1003_tienshan_mist',
        container: 'mp4',
        video_codec: 'hevc',
        resolution: '1080x1920',
        fps: 60,
        bitrate_kbps: 6100,
        audio_codec: 'aac',
        loudness_lufs: -15.4,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 12.0, label: 'Fog Horizon' },
          { index: 2, start_sec: 12.0, end_sec: 23.0, label: 'Ridge Break' },
          { index: 3, start_sec: 23.0, end_sec: 32.0, label: 'Summit Light' },
        ],
        thumb_path: '/media/vid_1003_tienshan_mist/thumb.jpg',
        report_path: '/media/vid_1003_tienshan_mist/report.json',
      },
      created_at: iso(240),
    },
    {
      video_id: 'vid_1004_travertine_pour',
      author_id: users[3].id,
      author_username: users[3].username,
      author_display_name: users[3].display_name,
      title: 'Travertine Extraction — 93°C Pour',
      caption: 'Slow gooseneck spiral over matte black ceramic V60.',
      topic: 'culinary',
      language: 'ru',
      hashtags: ['#coffee', '#pourover', '#tashkent'],
      poster_url: '/src/assets/images/video_poster_espresso_1796228737004.jpg',
      motion_preset: 'breath',
      duration_sec: 22,
      views_count: 11250,
      likes_count: 965,
      comments_count: 1,
      shares_count: 141,
      most_replayed_start_sec: 6.6,
      most_replayed_end_sec: 11.0,
      heatmap_buckets: [32, 40, 52, 64, 78, 89, 100, 96, 85, 72, 60, 51, 44, 38, 32, 28, 25, 22, 19, 16],
      inspect_report: {
        video_id: 'vid_1004_travertine_pour',
        container: 'mp4',
        video_codec: 'h264',
        resolution: '1080x1920',
        fps: 60,
        bitrate_kbps: 4850,
        audio_codec: 'aac',
        loudness_lufs: -13.8,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 6.0, label: 'Bloom Phase' },
          { index: 2, start_sec: 6.0, end_sec: 15.0, label: 'Steady Spiral' },
          { index: 3, start_sec: 15.0, end_sec: 22.0, label: 'Drawdown' },
        ],
        thumb_path: '/media/vid_1004_travertine_pour/thumb.jpg',
        report_path: '/media/vid_1004_travertine_pour/report.json',
      },
      created_at: iso(310),
    },
    {
      video_id: 'vid_1005_carrara_gallery',
      author_id: users[0].id,
      author_username: users[0].username,
      author_display_name: users[0].display_name,
      title: 'Carrara Monolith — Gallery Wall Detail',
      caption: 'Brushed steel framing and natural mineral veining under north light.',
      topic: 'design',
      poster_url: '/src/assets/images/marble_texture_hero_1796228735211.jpg',
      motion_preset: 'tilt_left',
      duration_sec: 26,
      views_count: 7840,
      likes_count: 618,
      comments_count: 0,
      shares_count: 74,
      most_replayed_start_sec: 10.4,
      most_replayed_end_sec: 15.6,
      heatmap_buckets: [22, 26, 31, 37, 45, 55, 68, 82, 95, 100, 90, 76, 61, 49, 40, 34, 29, 25, 20, 18],
      inspect_report: {
        video_id: 'vid_1005_carrara_gallery',
        container: 'mp4',
        video_codec: 'hevc',
        resolution: '1080x1920',
        fps: 30,
        bitrate_kbps: 4400,
        audio_codec: 'aac',
        loudness_lufs: -15.1,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 13.0, label: 'Vein Macro' },
          { index: 2, start_sec: 13.0, end_sec: 26.0, label: 'Steel Reveal' },
        ],
        thumb_path: '/media/vid_1005_carrara_gallery/thumb.jpg',
        report_path: '/media/vid_1005_carrara_gallery/report.json',
      },
      created_at: iso(390),
    },
    {
      video_id: 'vid_1006_glaze_kiln',
      author_id: users[1].id,
      author_username: users[1].username,
      author_display_name: users[1].display_name,
      title: 'Matte Ash Glaze — Unloading the Kiln',
      caption: '1,260°C reduction firing yields velvety charcoal stoneware.',
      topic: 'craft',
      poster_url: '/src/assets/images/video_poster_ceramic_1796228735607.jpg',
      motion_preset: 'drift',
      duration_sec: 20,
      views_count: 6420,
      likes_count: 511,
      comments_count: 0,
      shares_count: 52,
      most_replayed_start_sec: 11.0,
      most_replayed_end_sec: 14.0,
      heatmap_buckets: [19, 24, 29, 34, 42, 48, 57, 65, 74, 86, 98, 100, 88, 70, 56, 44, 35, 29, 23, 19],
      inspect_report: {
        video_id: 'vid_1006_glaze_kiln',
        container: 'mp4',
        video_codec: 'h264',
        resolution: '1080x1920',
        fps: 60,
        bitrate_kbps: 4950,
        audio_codec: 'aac',
        loudness_lufs: -14.7,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 10.0, label: 'Kiln Door' },
          { index: 2, start_sec: 10.0, end_sec: 20.0, label: 'Texture Inspection' },
        ],
        thumb_path: '/media/vid_1006_glaze_kiln/thumb.jpg',
        report_path: '/media/vid_1006_glaze_kiln/report.json',
      },
      created_at: iso(470),
    },
    {
      video_id: 'vid_1007_shadow_stair',
      author_id: users[2].id,
      author_username: users[2].username,
      author_display_name: users[2].display_name,
      title: 'Basalt & Snow — High Pass Crossing',
      caption: 'Wind-carved ridgelines captured on 35mm monochrome glass.',
      topic: 'nature',
      poster_url: '/src/assets/images/video_poster_alpine_1796228735598.jpg',
      motion_preset: 'zoom_slow',
      duration_sec: 25,
      views_count: 13105,
      likes_count: 1120,
      comments_count: 0,
      shares_count: 148,
      most_replayed_start_sec: 13.7,
      most_replayed_end_sec: 17.5,
      heatmap_buckets: [21, 24, 29, 35, 42, 49, 55, 63, 71, 80, 89, 100, 95, 81, 64, 52, 41, 33, 27, 21],
      inspect_report: {
        video_id: 'vid_1007_shadow_stair',
        container: 'mp4',
        video_codec: 'hevc',
        resolution: '1080x1920',
        fps: 60,
        bitrate_kbps: 5800,
        audio_codec: 'aac',
        loudness_lufs: -15.8,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 12.5, label: 'Ascent Trail' },
          { index: 2, start_sec: 12.5, end_sec: 25.0, label: 'Glacier Crest' },
        ],
        thumb_path: '/media/vid_1007_shadow_stair/thumb.jpg',
        report_path: '/media/vid_1007_shadow_stair/report.json',
      },
      created_at: iso(540),
    },
    {
      video_id: 'vid_1008_filter_ritual',
      author_id: users[3].id,
      author_username: users[3].username,
      author_display_name: users[3].display_name,
      title: 'Quiet Morning Filter — Single Origin',
      caption: 'Precision grind consistency and clean mineral water chemistry.',
      topic: 'culinary',
      poster_url: '/src/assets/images/video_poster_espresso_1796228737004.jpg',
      motion_preset: 'pan_up',
      duration_sec: 24,
      views_count: 8930,
      likes_count: 734,
      comments_count: 0,
      shares_count: 88,
      most_replayed_start_sec: 7.2,
      most_replayed_end_sec: 12.0,
      heatmap_buckets: [28, 36, 48, 62, 79, 94, 100, 93, 81, 68, 56, 47, 39, 34, 30, 27, 24, 21, 18, 15],
      inspect_report: {
        video_id: 'vid_1008_filter_ritual',
        container: 'mp4',
        video_codec: 'h264',
        resolution: '1080x1920',
        fps: 30,
        bitrate_kbps: 4250,
        audio_codec: 'aac',
        loudness_lufs: -14.0,
        scenes: [
          { index: 1, start_sec: 0, end_sec: 11.0, label: 'Kettle Pour' },
          { index: 2, start_sec: 11.0, end_sec: 24.0, label: 'Glass Carafe' },
        ],
        thumb_path: '/media/vid_1008_filter_ritual/thumb.jpg',
        report_path: '/media/vid_1008_filter_ritual/report.json',
      },
      created_at: iso(620),
    },
  ];

  const comments: CommentItem[] = [
    {
      id: 'cmt_1',
      video_id: 'vid_1001_spiral_concrete',
      user_id: users[1].id,
      username: users[1].username,
      body: 'Yorug‘lik va soya kontrasti marmar dizayn bilan juda uyg‘un.',
      created_at: iso(45),
    },
    {
      id: 'cmt_2',
      video_id: 'vid_1001_spiral_concrete',
      user_id: users[2].id,
      username: users[2].username,
      body: '14-sekunddagi eng ko‘p qayta ko‘rilgan kadr haqiqatan ham zo‘r chiqqan.',
      created_at: iso(20),
    },
    {
      id: 'cmt_3',
      video_id: 'vid_1002_obsidian_clay',
      user_id: users[0].id,
      username: users[0].username,
      body: 'Minimalizm va sokin ritm — ko‘zni umuman charchatmaydi.',
      created_at: iso(70),
    },
    {
      id: 'cmt_4',
      video_id: 'vid_1003_tienshan_mist',
      user_id: users[3].id,
      username: users[3].username,
      body: 'Ала-Тоонун таңкы туманы укмуш тартылыптыр.',
      created_at: iso(95),
    },
    {
      id: 'cmt_5',
      video_id: 'vid_1004_travertine_pour',
      user_id: users[1].id,
      username: users[1].username,
      body: 'Чистая композиция и спокойный темп.',
      created_at: iso(110),
    },
  ];

  const campaigns: SponsorCampaign[] = [
    {
      id: 'cmp_aethel_feed',
      brand_name: 'AETHEL ACOUSTICS',
      headline: 'Monolith M1 — Machined Aluminum & Carrara Reference Audio',
      body_copy: 'Studio-calibrated room acoustics sculpted for architectural interiors.',
      cta_label: 'Explore Edition',
      target_url: 'https://example.com/aethel-m1',
      visual_url: '/src/assets/images/sponsor_monolith_audio_1796228736823.jpg',
      placement: 'feed_card',
      midroll_mode: 'soft_card',
      status: 'active',
      impressions: 4280,
      clicks: 318,
      midroll_completes: 0,
      created_at: iso(1800),
    },
    {
      id: 'cmp_carrara_soft',
      brand_name: 'CARRARA ATELIER',
      headline: 'Architectural Stone Surfaces — 2026 Collection',
      body_copy: 'Honed Italian marble panels engineered for acoustic studios.',
      cta_label: 'View Catalog',
      target_url: 'https://example.com/carrara-atelier',
      visual_url: '/src/assets/images/marble_texture_hero_1796228735211.jpg',
      placement: 'midroll',
      midroll_mode: 'soft_card',
      status: 'active',
      impressions: 1940,
      clicks: 146,
      midroll_completes: 1710,
      created_at: iso(1400),
    },
    {
      id: 'cmp_nomad_pause',
      brand_name: 'NOMAD ROASTERS',
      headline: 'Single-Origin Filter Reserve — High Altitude Harvest',
      body_copy: 'Small-batch light roast delivered across Central Asia.',
      cta_label: 'Order Sample',
      target_url: 'https://example.com/nomad-roasters',
      visual_url: '/src/assets/images/video_poster_espresso_1796228737004.jpg',
      placement: 'midroll',
      midroll_mode: 'pause_overlay',
      status: 'active',
      impressions: 1320,
      clicks: 112,
      midroll_completes: 1185,
      created_at: iso(900),
    },
  ];

  return {
    users,
    videos,
    likes: [],
    comments,
    shares: [],
    api_keys: [],
    campaigns,
    view_records: [],
    monetization: createDefaultMonetizationConfig(),
  };
}

class GiosStore {
  private db: DatabaseSchema;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_PATH)) {
      try {
        const raw = fs.readFileSync(DB_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        const seed = createSeedData();
        this.db = {
          users: Array.isArray(parsed.users) ? parsed.users : seed.users,
          videos: Array.isArray(parsed.videos) ? parsed.videos : seed.videos,
          likes: Array.isArray(parsed.likes) ? parsed.likes : [],
          comments: Array.isArray(parsed.comments) ? parsed.comments : seed.comments,
          shares: Array.isArray(parsed.shares) ? parsed.shares : [],
          api_keys: Array.isArray(parsed.api_keys) ? parsed.api_keys : [],
          campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : seed.campaigns,
          view_records: Array.isArray(parsed.view_records) ? parsed.view_records : [],
          monetization: parsed.monetization
            ? {
                ...createDefaultMonetizationConfig(),
                ...parsed.monetization,
                adsense: { ...createDefaultMonetizationConfig().adsense, ...(parsed.monetization.adsense ?? {}) },
                monetag: { ...createDefaultMonetizationConfig().monetag, ...(parsed.monetization.monetag ?? {}) },
                custom_plugin: {
                  ...createDefaultMonetizationConfig().custom_plugin,
                  ...(parsed.monetization.custom_plugin ?? {}),
                },
              }
            : createDefaultMonetizationConfig(),
        };
      } catch {
        this.db = createSeedData();
        this.persist();
      }
    } else {
      this.db = createSeedData();
      this.persist();
    }
  }

  private persist(): void {
    const tmp = `${DB_PATH}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.db, null, 2), 'utf-8');
    fs.renameSync(tmp, DB_PATH);
  }

  private sanitizeUser(user: StoredUser): UserPublic {
    const { password_hash: _ignored, ...pub } = user;
    return pub;
  }

  hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
  }

  verifyPassword(password: string, stored: string | null): boolean {
    if (!stored || !stored.includes(':')) return false;
    const [salt, expectedHex] = stored.split(':');
    const actual = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (actual.length !== expected.length) return false;
    return crypto.timingSafeEqual(actual, expected);
  }

  isUsernameAvailable(username: string, excludeUserId?: string): boolean {
    const norm = username.trim().toLowerCase();
    return !this.db.users.some((u) => u.username.toLowerCase() === norm && u.id !== excludeUserId);
  }

  registerUser(username: string, displayName: string, password: string): { user?: UserPublic; error?: string } {
    const norm = username.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,24}$/.test(norm)) {
      return { error: 'Username must be 3–24 characters using a-z, 0-9, _ or .' };
    }
    if (password.length < 6) {
      return { error: 'Password must be at least 6 characters.' };
    }
    if (!this.isUsernameAvailable(norm)) {
      return { error: 'Username is already taken.' };
    }
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      username: norm,
      display_name: displayName.trim() || norm,
      role: 'creator',
      bio: 'GIO.S creator & visual storyteller.',
      created_at: new Date().toISOString(),
      username_history: [],
      password_hash: this.hashPassword(password),
    };
    this.db.users.push(newUser);
    this.persist();
    return { user: this.sanitizeUser(newUser) };
  }

  authenticateUser(username: string, password: string): UserPublic | null {
    const norm = username.trim().toLowerCase();
    const found = this.db.users.find((u) => u.username.toLowerCase() === norm);
    if (!found || !this.verifyPassword(password, found.password_hash)) {
      return null;
    }
    return this.sanitizeUser(found);
  }

  upsertGoogleUser(input: { firebaseUid: string; email: string; displayName?: string }): UserPublic {
    const cleanUid = input.firebaseUid.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
    const normEmail = input.email.trim().toLowerCase();

    let found = this.db.users.find(
      (u) => u.firebase_uid === cleanUid || (u.email && u.email.toLowerCase() === normEmail),
    );

    if (found) {
      let changed = false;
      if (found.firebase_uid !== cleanUid) {
        found.firebase_uid = cleanUid;
        changed = true;
      }
      if (found.email !== normEmail) {
        found.email = normEmail;
        changed = true;
      }
      if (changed) this.persist();
      return this.sanitizeUser(found);
    }

    const rawLocal = (normEmail.split('@')[0] || 'creator')
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '_')
      .replace(/^_+|_+$/g, '');
    const baseCandidate = (rawLocal.length >= 3 ? rawLocal : `user_${rawLocal}`).slice(0, 20);
    let candidate = baseCandidate;
    let suffix = 1;
    while (!this.isUsernameAvailable(candidate)) {
      const tag = `_${suffix}`;
      candidate = `${baseCandidate.slice(0, 24 - tag.length)}${tag}`;
      suffix += 1;
    }

    const newUser: StoredUser = {
      id: `usr_${cleanUid}`,
      firebase_uid: cleanUid,
      email: normEmail,
      username: candidate,
      display_name: (input.displayName || baseCandidate).trim().slice(0, 80),
      role: 'creator',
      bio: 'GIO.S creator · Google verified',
      created_at: new Date().toISOString(),
      username_history: [],
      password_hash: null,
    };
    this.db.users.push(newUser);
    this.persist();
    return this.sanitizeUser(newUser);
  }

  getUserById(userId: string): UserPublic | null {
    const found = this.db.users.find((u) => u.id === userId);
    return found ? this.sanitizeUser(found) : null;
  }

  updateUsername(userId: string, nextUsername: string): { user?: UserPublic; error?: string } {
    const norm = nextUsername.trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,24}$/.test(norm)) {
      return { error: 'Username must be 3–24 characters using a-z, 0-9, _ or .' };
    }
    if (!this.isUsernameAvailable(norm, userId)) {
      return { error: 'Username is already taken.' };
    }
    const target = this.db.users.find((u) => u.id === userId);
    if (!target) {
      return { error: 'User not found.' };
    }
    const oldUsername = target.username;
    if (oldUsername !== norm) {
      target.username_history.unshift({
        old_username: oldUsername,
        new_username: norm,
        changed_at: new Date().toISOString(),
      });
      target.username = norm;
      // Propagate mutable username display across authored videos & comments while immutable author_id stays constant
      for (const v of this.db.videos) {
        if (v.author_id === userId) {
          v.author_username = norm;
        }
      }
      for (const cm of this.db.comments) {
        if (cm.user_id === userId) {
          cm.username = norm;
        }
      }
      this.persist();
    }
    return { user: this.sanitizeUser(target) };
  }

  listApiKeys(userId: string): ApiKeyRecord[] {
    return this.db.api_keys
      .filter((k) => k.user_id === userId)
      .map(({ user_id: _u, key_hash: _h, ...rec }) => rec)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  createApiKey(
    userId: string,
    name: string,
    editionTier: EditionMode,
    scopes: string[],
  ): { record: ApiKeyRecord; plaintext: string } {
    const prefixTag = editionTier === 'commercial' ? 'gios_cm_' : 'gios_os_';
    const secretPart = crypto.randomBytes(20).toString('hex');
    const plaintext = `${prefixTag}${secretPart}`;
    const keyHash = crypto
      .createHash('sha256')
      .update(`${plaintext}:${API_KEY_PEPPER}`)
      .digest('hex');

    const stored: StoredApiKey = {
      id: `key_${crypto.randomUUID().slice(0, 12)}`,
      user_id: userId,
      name: name.trim().slice(0, 48) || 'Default Key',
      prefix: plaintext.slice(0, 14),
      key_hash: keyHash,
      edition_tier: editionTier,
      scopes: scopes.length > 0 ? scopes : ['feed:read'],
      created_at: new Date().toISOString(),
      revoked_at: null,
    };
    this.db.api_keys.push(stored);
    this.persist();
    const { user_id: _u, key_hash: _h, ...rec } = stored;
    return { record: rec, plaintext };
  }

  revokeApiKey(userId: string, keyId: string): boolean {
    const found = this.db.api_keys.find((k) => k.id === keyId && k.user_id === userId && !k.revoked_at);
    if (!found) return false;
    found.revoked_at = new Date().toISOString();
    this.persist();
    return true;
  }

  createVideo(
    user: UserPublic,
    input: {
      title: string;
      caption: string;
      hashtags: string[];
      topic: string;
      language: LanguageCode;
      media_url: string;
      duration_sec: number;
      resolution: string;
      container: string;
    },
  ): VideoItem {
    const videoId = `vid_${Date.now()}_${crypto.randomUUID().slice(0, 6)}`;
    const dur = Math.max(3, Math.min(600, Math.round(input.duration_sec || 15)));
    const midStart = Number((dur * 0.35).toFixed(1));
    const midEnd = Number((dur * 0.55).toFixed(1));

    const stored: StoredVideo = {
      video_id: videoId,
      author_id: user.id,
      author_username: user.username,
      author_display_name: user.display_name,
      title: input.title.trim().slice(0, 140),
      caption: input.caption.trim().slice(0, 400),
      topic: input.topic,
      language: input.language,
      hashtags: input.hashtags.slice(0, 10),
      poster_url: '/src/assets/images/marble_texture_hero_1796228735211.jpg',
      video_url: input.media_url,
      motion_preset: 'zoom_slow',
      duration_sec: dur,
      views_count: 0,
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
      ad_impressions: 0,
      ad_clicks: 0,
      most_replayed_start_sec: midStart,
      most_replayed_end_sec: midEnd,
      heatmap_buckets: [22, 26, 32, 40, 52, 68, 84, 100, 92, 78, 62, 50, 44, 38, 34, 30, 26, 24, 21, 18],
      inspect_report: {
        video_id: videoId,
        container: input.container,
        video_codec: input.container === 'webm' ? 'vp9' : 'h264',
        resolution: input.resolution || '1080x1920',
        fps: 30,
        bitrate_kbps: 4800,
        audio_codec: 'aac',
        loudness_lufs: -14.0,
        scenes: [
          { index: 1, start_sec: 0, end_sec: Number((dur * 0.5).toFixed(1)), label: 'Opening Frame' },
          { index: 2, start_sec: Number((dur * 0.5).toFixed(1)), end_sec: dur, label: 'Peak Sequence' },
        ],
        thumb_path: input.media_url,
        report_path: `/media/${videoId}/report.json`,
      },
      created_at: new Date().toISOString(),
    };

    this.db.videos.unshift(stored);
    this.persist();
    return {
      type: 'video',
      ...stored,
      liked_by_me: false,
    };
  }

  getAntiFatigueFeed(params: {
    viewerKey: string;
    userId?: string;
    topic?: string;
    preferredLang?: LanguageCode;
    resetSeen?: boolean;
    enableAds: boolean;
  }): { entries: FeedEntry[]; seen_count: number; reset_applied: boolean } {
    const { viewerKey, userId, topic, preferredLang, resetSeen, enableAds } = params;
    if (resetSeen) {
      sessionSeenVideos.delete(viewerKey);
    }
    const seen = sessionSeenVideos.get(viewerKey) ?? new Set<string>();
    sessionSeenVideos.set(viewerKey, seen);

    const pool = this.db.videos.filter((v) => !topic || topic === 'all' || v.topic === topic);
    let unseen = pool.filter((v) => !seen.has(v.video_id));
    let resetApplied = false;

    if (unseen.length === 0 && pool.length > 0) {
      seen.clear();
      unseen = [...pool];
      resetApplied = true;
    }

    // Recommendation ranking: freshness (uploaded videos) + viewer language affinity + engagement/hashtags
    const nowMs = Date.now();
    const scoreVideo = (v: StoredVideo): number => {
      const ageHours = Math.max(0, (nowMs - new Date(v.created_at).getTime()) / 3_600_000);
      const isFreshUpload = Boolean(v.video_url) || ageHours < 6;
      const freshnessScore = isFreshUpload ? Math.max(40, 220 - ageHours * 20) : Math.max(0, 24 - ageHours * 0.5);
      const langScore = preferredLang && v.language === preferredLang ? 55 : 0;
      const tagScore = Math.min(20, (v.hashtags?.length ?? 0) * 4);
      const engagementScore = Math.min(40, Math.log10(Math.max(1, v.likes_count + v.views_count * 0.1)) * 12);
      return freshnessScore + langScore + tagScore + engagementScore;
    };

    const remaining = [...unseen].sort((a, b) => scoreVideo(b) - scoreVideo(a));

    // Anti-fatigue diverse ordering: penalize consecutive same-author and same-topic while keeping top ranked item first
    const ordered: StoredVideo[] = [];
    let lastAuthor = '';
    let lastTopic = '';

    while (remaining.length > 0) {
      let pickIdx = remaining.findIndex((v) => v.author_id !== lastAuthor && v.topic !== lastTopic);
      if (pickIdx === -1) {
        pickIdx = remaining.findIndex((v) => v.author_id !== lastAuthor);
      }
      if (pickIdx === -1) {
        pickIdx = 0;
      }
      const [chosen] = remaining.splice(pickIdx, 1);
      ordered.push(chosen);
      lastAuthor = chosen.author_id;
      lastTopic = chosen.topic;
    }

    const likedSet = new Set(
      userId ? this.db.likes.filter((l) => l.user_id === userId).map((l) => l.video_id) : [],
    );

    const activeNetworks = this.getActiveNetworks();
    const interval = Math.max(1, Math.min(20, Math.round(this.db.monetization.feed_interval || 3)));
    const shouldInsertAds = enableAds && this.db.monetization.ads_enabled && activeNetworks.length > 0;
    const entries: FeedEntry[] = [];

    ordered.forEach((v, idx) => {
      entries.push({
        type: 'video',
        ...v,
        liked_by_me: likedSet.has(v.video_id),
      });
      if (shouldInsertAds && (idx + 1) % interval === 0) {
        const netIndex = Math.floor(idx / interval) % activeNetworks.length;
        const primaryNetwork = activeNetworks[netIndex];
        entries.push(this.buildFeedAdSlot(idx + 1, primaryNetwork));
      }
    });

    return { entries, seen_count: seen.size, reset_applied: resetApplied };
  }

  private getActiveNetworks(): AdNetworkType[] {
    const m = this.db.monetization;
    const out: AdNetworkType[] = [];
    if (m.adsense.enabled && m.adsense.client_id) out.push('adsense');
    if (m.monetag.enabled && (m.monetag.zone_id || m.monetag.script_url)) out.push('monetag');
    if (m.custom_plugin.enabled) out.push('custom_plugin');
    return out;
  }

  private buildFeedAdSlot(afterVideoIndex: number, primaryNetwork: AdNetworkType): FeedAdSlotItem {
    const m = this.db.monetization;
    const labelMap: Record<AdNetworkType, string> = {
      adsense: 'Google AdSense',
      monetag: 'Monetag',
      custom_plugin: m.custom_plugin.plugin_name || 'Reklama Plagini',
    };
    return {
      type: 'ad_slot',
      slot_id: `adslot_${afterVideoIndex}_${primaryNetwork}`,
      after_video_index: afterVideoIndex,
      primary_network: primaryNetwork,
      label: labelMap[primaryNetwork],
      headline: m.custom_plugin.fallback_title || 'GIO.S Monetization Slot',
      cta_label: m.custom_plugin.fallback_cta || 'Batafsil',
      target_url: m.custom_plugin.fallback_url || 'https://asilbek-011.duckdns.org',
    };
  }

  toggleLike(userId: string, videoId: string): { liked: boolean; likes_count: number } | null {
    const video = this.db.videos.find((v) => v.video_id === videoId);
    if (!video) return null;

    const alreadyLiked = this.db.likes.some((l) => l.user_id === userId && l.video_id === videoId);
    let liked = false;
    if (alreadyLiked) {
      // Remove any matching like entries for strict 1-user-1-like enforcement
      this.db.likes = this.db.likes.filter((l) => !(l.user_id === userId && l.video_id === videoId));
      video.likes_count = Math.max(0, video.likes_count - 1);
      liked = false;
    } else {
      this.db.likes.push({ user_id: userId, video_id: videoId, created_at: new Date().toISOString() });
      video.likes_count += 1;
      liked = true;
    }
    this.persist();
    return { liked, likes_count: video.likes_count };
  }

  recordView(
    videoId: string,
    viewerKey: string,
    opts?: { countView?: boolean; replayedBucket?: number },
  ): { counted: boolean; views_count: number; most_replayed_start_sec: number; most_replayed_end_sec: number; heatmap_buckets: number[] } | null {
    const video = this.db.videos.find((v) => v.video_id === videoId);
    if (!video) return null;

    const countView = opts?.countView !== false;
    const replayedBucket = opts?.replayedBucket;

    const seenSet = sessionSeenVideos.get(viewerKey) ?? new Set<string>();
    seenSet.add(videoId);
    sessionSeenVideos.set(viewerKey, seenSet);

    const now = Date.now();
    // Prune expired records lazily
    if (this.db.view_records.length > 20000) {
      this.db.view_records = this.db.view_records.filter((r) => r.expires_at > now).slice(-15000);
    }

    const dedupKey = `${videoId}:${viewerKey}`;
    let counted = false;

    if (countView) {
      const existingIdx = this.db.view_records.findIndex((r) => r.key === dedupKey);
      const existing = existingIdx >= 0 ? this.db.view_records[existingIdx] : undefined;
      if (!existing || now > existing.expires_at) {
        if (existingIdx >= 0) {
          this.db.view_records[existingIdx].expires_at = now + VIEW_COOLDOWN_MS;
        } else {
          this.db.view_records.push({
            key: dedupKey,
            video_id: videoId,
            expires_at: now + VIEW_COOLDOWN_MS,
          });
        }
        video.views_count += 1;
        if (this.db.monetization.ads_enabled && this.db.monetization.in_video_enabled) {
          video.ad_impressions = (video.ad_impressions ?? 0) + 1;
        }
        counted = true;
      }
    }

    if (typeof replayedBucket === 'number' && replayedBucket >= 0 && replayedBucket < 20) {
      video.heatmap_buckets[replayedBucket] = Math.min(100, (video.heatmap_buckets[replayedBucket] ?? 10) + 4);
      let maxIdx = 0;
      for (let i = 1; i < video.heatmap_buckets.length; i++) {
        if (video.heatmap_buckets[i] > video.heatmap_buckets[maxIdx]) maxIdx = i;
      }
      const step = video.duration_sec / 20;
      video.most_replayed_start_sec = Number((maxIdx * step).toFixed(1));
      video.most_replayed_end_sec = Number(((maxIdx + 1) * step).toFixed(1));
    }

    if (counted || typeof replayedBucket === 'number') {
      this.persist();
    }

    return {
      counted,
      views_count: video.views_count,
      most_replayed_start_sec: video.most_replayed_start_sec,
      most_replayed_end_sec: video.most_replayed_end_sec,
      heatmap_buckets: [...video.heatmap_buckets],
    };
  }

  listComments(videoId: string): CommentItem[] {
    return this.db.comments
      .filter((c) => c.video_id === videoId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  addComment(videoId: string, user: UserPublic, body: string): { comment?: CommentItem; comments_count?: number; error?: string } {
    const clean = body.trim();
    if (!clean || clean.length > 500) {
      return { error: 'Comment must be between 1 and 500 characters.' };
    }
    const video = this.db.videos.find((v) => v.video_id === videoId);
    if (!video) return { error: 'Video not found.' };

    const comment: CommentItem = {
      id: `cmt_${crypto.randomUUID().slice(0, 10)}`,
      video_id: videoId,
      user_id: user.id,
      username: user.username,
      body: clean,
      created_at: new Date().toISOString(),
    };
    this.db.comments.unshift(comment);
    video.comments_count += 1;
    this.persist();
    return { comment, comments_count: video.comments_count };
  }

  recordShare(videoId: string, userId: string | null, channel: string): { shares_count: number } | null {
    const video = this.db.videos.find((v) => v.video_id === videoId);
    if (!video) return null;
    this.db.shares.push({
      id: `shr_${crypto.randomUUID().slice(0, 10)}`,
      video_id: videoId,
      user_id: userId,
      channel: channel || 'copy_link',
      created_at: new Date().toISOString(),
    });
    video.shares_count += 1;
    this.persist();
    return { shares_count: video.shares_count };
  }

  listCampaigns(): SponsorCampaign[] {
    return [...this.db.campaigns].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  getMidrollCampaign(preferredIndex = 0): SponsorCampaign | null {
    const active = this.db.campaigns.filter((c) => c.placement === 'midroll' && c.status === 'active');
    if (active.length === 0) return null;
    return active[preferredIndex % active.length];
  }

  createCampaign(input: {
    brand_name: string;
    headline: string;
    body_copy: string;
    cta_label: string;
    target_url: string;
    placement: 'feed_card' | 'midroll';
    midroll_mode: MidrollMode;
  }): SponsorCampaign {
    const campaign: SponsorCampaign = {
      id: `cmp_${crypto.randomUUID().slice(0, 10)}`,
      brand_name: input.brand_name.trim().slice(0, 64),
      headline: input.headline.trim().slice(0, 140),
      body_copy: input.body_copy.trim().slice(0, 260),
      cta_label: input.cta_label.trim().slice(0, 32) || 'Learn More',
      target_url: input.target_url.trim() || 'https://example.com',
      visual_url:
        input.placement === 'feed_card'
          ? '/src/assets/images/sponsor_monolith_audio_1796228736823.jpg'
          : '/src/assets/images/marble_texture_hero_1796228735211.jpg',
      placement: input.placement,
      midroll_mode: input.midroll_mode,
      status: 'active',
      impressions: 0,
      clicks: 0,
      midroll_completes: 0,
      created_at: new Date().toISOString(),
    };
    this.db.campaigns.unshift(campaign);
    this.persist();
    return campaign;
  }

  toggleCampaignStatus(campaignId: string): SponsorCampaign | null {
    const found = this.db.campaigns.find((c) => c.id === campaignId);
    if (!found) return null;
    found.status = found.status === 'active' ? 'paused' : 'active';
    this.persist();
    return found;
  }

  updateCampaignMidrollMode(campaignId: string, mode: MidrollMode): SponsorCampaign | null {
    const found = this.db.campaigns.find((c) => c.id === campaignId);
    if (!found) return null;
    found.midroll_mode = mode;
    this.persist();
    return found;
  }

  trackAdEvent(campaignId: string, eventType: 'impression' | 'click' | 'midroll_complete'): SponsorCampaign | null {
    const found = this.db.campaigns.find((c) => c.id === campaignId);
    if (!found) return null;
    if (eventType === 'impression') found.impressions += 1;
    if (eventType === 'click') found.clicks += 1;
    if (eventType === 'midroll_complete') found.midroll_completes += 1;
    this.persist();
    return found;
  }

  getMonetizationConfig(): MonetizationConfig {
    return structuredClone(this.db.monetization);
  }

  updateMonetizationConfig(next: MonetizationConfig): MonetizationConfig {
    this.db.monetization = {
      ...next,
      updated_at: new Date().toISOString(),
    };
    this.persist();
    return this.getMonetizationConfig();
  }

  trackMonetizationEvent(eventType: 'impression' | 'click' | 'in_video_complete', videoId?: string): void {
    if (videoId) {
      const video = this.db.videos.find((v) => v.video_id === videoId);
      if (video) {
        if (eventType === 'impression') {
          video.ad_impressions = (video.ad_impressions ?? 0) + 1;
        } else if (eventType === 'click') {
          video.ad_clicks = (video.ad_clicks ?? 0) + 1;
        }
        this.persist();
      }
    }
  }

  getMonetizationDashboard(userId?: string): MonetizationDashboard {
    const cfg = this.getMonetizationConfig();
    const baseRpm = Math.max(0.25, Math.min(25, Number(cfg.estimated_rpm_usd || 1.65)));
    const connectedNetworks = this.getActiveNetworks();
    const networkMultiplier = Math.max(0.6, 0.75 + connectedNetworks.length * 0.2);

    const rows: VideoMonetizationRow[] = [...this.db.videos]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .map((v) => {
        const impressions = v.ad_impressions ?? Math.round(v.views_count * 0.62);
        const clicks = v.ad_clicks ?? Math.round(impressions * 0.032);
        const videoRpm = cfg.ads_enabled ? Number((baseRpm * networkMultiplier).toFixed(2)) : 0;
        const revenue = cfg.ads_enabled ? Number(((v.views_count / 1000) * videoRpm + clicks * 0.015).toFixed(2)) : 0;
        return {
          video_id: v.video_id,
          author_id: v.author_id,
          author_username: v.author_username,
          title: v.title,
          topic: v.topic,
          poster_url: v.poster_url,
          views_count: v.views_count,
          likes_count: v.likes_count,
          comments_count: v.comments_count,
          ad_impressions: impressions,
          ad_clicks: clicks,
          rpm_usd: videoRpm,
          estimated_revenue_usd: revenue,
          eligible: cfg.ads_enabled && connectedNetworks.length > 0 && v.duration_sec >= 5,
          created_at: v.created_at,
        };
      });

    const totalViews = rows.reduce((acc, r) => acc + r.views_count, 0);
    const totalImpressions = rows.reduce((acc, r) => acc + r.ad_impressions, 0);
    const totalClicks = rows.reduce((acc, r) => acc + r.ad_clicks, 0);
    const totalRevenue = Number(rows.reduce((acc, r) => acc + r.estimated_revenue_usd, 0).toFixed(2));
    const userRows = userId ? rows.filter((r) => r.author_id === userId) : [];
    const userViews = userRows.reduce((acc, r) => acc + r.views_count, 0);
    const userRevenue = Number(userRows.reduce((acc, r) => acc + r.estimated_revenue_usd, 0).toFixed(2));
    const ctrPct = totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;

    return {
      config: cfg,
      summary: {
        total_views: totalViews,
        user_views: userViews,
        total_ad_impressions: totalImpressions,
        total_ad_clicks: totalClicks,
        ctr_pct: ctrPct,
        estimated_rpm_usd: cfg.ads_enabled ? Number((baseRpm * networkMultiplier).toFixed(2)) : 0,
        estimated_revenue_usd: totalRevenue,
        user_revenue_usd: userRevenue,
        total_videos: rows.length,
        user_videos: userRows.length,
        eligible_videos: rows.filter((r) => r.eligible).length,
        connected_networks: connectedNetworks,
      },
      videos: rows,
    };
  }

  getAnalyticsOverview(params: {
    userId?: string;
    scope: AnalyticsScope;
    range: AnalyticsRange;
  }): AnalyticsOverview {
    const { userId, scope, range } = params;
    const cfg = this.getMonetizationConfig();
    const baseRpm = Math.max(0.25, Math.min(25, Number(cfg.estimated_rpm_usd || 1.65)));
    const connectedNetworks = this.getActiveNetworks();
    const networkMultiplier = Math.max(0.6, 0.75 + connectedNetworks.length * 0.2);
    const effectiveRpm = cfg.ads_enabled ? Number((baseRpm * networkMultiplier).toFixed(2)) : 0;

    const scopedVideos =
      scope === 'mine' && userId
        ? this.db.videos.filter((v) => v.author_id === userId)
        : scope === 'mine'
          ? []
          : [...this.db.videos];

    const topVideos: AnalyticsVideoMetric[] = scopedVideos
      .map((v) => {
        const interactions = v.likes_count + v.comments_count + v.shares_count;
        const engagementRate = v.views_count > 0 ? Number(((interactions / v.views_count) * 100).toFixed(2)) : 0;
        const impressions = v.ad_impressions ?? Math.round(v.views_count * 0.62);
        const clicks = v.ad_clicks ?? Math.round(impressions * 0.032);
        const revenue = cfg.ads_enabled ? Number(((v.views_count / 1000) * effectiveRpm + clicks * 0.015).toFixed(2)) : 0;
        return {
          video_id: v.video_id,
          author_id: v.author_id,
          author_username: v.author_username,
          title: v.title,
          topic: v.topic,
          language: (v.language ?? 'uz') as LanguageCode,
          poster_url: v.poster_url,
          duration_sec: v.duration_sec,
          views_count: v.views_count,
          likes_count: v.likes_count,
          comments_count: v.comments_count,
          shares_count: v.shares_count,
          interactions,
          engagement_rate_pct: engagementRate,
          estimated_revenue_usd: revenue,
          most_replayed_start_sec: v.most_replayed_start_sec,
          most_replayed_end_sec: v.most_replayed_end_sec,
          created_at: v.created_at,
        };
      })
      .sort((a, b) => b.views_count - a.views_count);

    const totalViews = topVideos.reduce((acc, v) => acc + v.views_count, 0);
    const totalLikes = topVideos.reduce((acc, v) => acc + v.likes_count, 0);
    const totalComments = topVideos.reduce((acc, v) => acc + v.comments_count, 0);
    const totalShares = topVideos.reduce((acc, v) => acc + v.shares_count, 0);
    const totalInteractions = totalLikes + totalComments + totalShares;
    const engagementRatePct = totalViews > 0 ? Number(((totalInteractions / totalViews) * 100).toFixed(2)) : 0;
    const totalRevenue = Number(topVideos.reduce((acc, v) => acc + v.estimated_revenue_usd, 0).toFixed(2));
    const totalImpressions = scopedVideos.reduce(
      (acc, v) => acc + (v.ad_impressions ?? Math.round(v.views_count * 0.62)),
      0,
    );
    const totalClicks = scopedVideos.reduce(
      (acc, v) => acc + (v.ad_clicks ?? Math.round((v.ad_impressions ?? Math.round(v.views_count * 0.62)) * 0.032)),
      0,
    );
    const ctrPct = totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;
    const avgDuration =
      topVideos.length > 0
        ? Math.round(topVideos.reduce((acc, v) => acc + v.duration_sec, 0) / topVideos.length)
        : 0;

    // Build deterministic trend series anchored to real videos & timestamped interactions
    const numDays = range === '7d' ? 7 : range === '30d' ? 14 : 12;
    const stepDays = range === '7d' ? 1 : range === '30d' ? 2 : 3;
    const now = new Date();
    const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const dayMs = 86_400_000;

    const bucketDates: Array<{ startMs: number; endMs: number; date: string; label: string }> = [];
    for (let i = numDays - 1; i >= 0; i--) {
      const endMs = todayUtc - i * stepDays * dayMs + dayMs - 1;
      const startMs = todayUtc - (i * stepDays + (stepDays - 1)) * dayMs;
      const d = new Date(todayUtc - i * stepDays * dayMs);
      const isoDate = d.toISOString().slice(0, 10);
      const label = `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`;
      bucketDates.push({ startMs, endMs, date: isoDate, label });
    }

    const windowScale = range === '7d' ? 0.42 : range === '30d' ? 0.78 : 1.0;
    const trendPoints: AnalyticsTrendPoint[] = bucketDates.map((b) => ({
      date: b.date,
      label: b.label,
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      interactions: 0,
      revenue_usd: 0,
    }));

    const scopedVideoIds = new Set(scopedVideos.map((v) => v.video_id));

    for (const v of scopedVideos) {
      const createdMs = new Date(v.created_at).getTime();
      const targetViews = Math.round(v.views_count * windowScale);
      const targetLikes = Math.round(v.likes_count * windowScale);
      const targetComments = Math.round(v.comments_count * windowScale);
      const targetShares = Math.round(v.shares_count * windowScale);

      // Compute organic weights across buckets where this video existed (with upward momentum)
      const weights = bucketDates.map((b, idx) => {
        if (b.endMs < createdMs - dayMs) return 0;
        const hashSeed = (v.video_id.charCodeAt(4) + idx * 7) % 5;
        const momentum = 0.65 + (idx / Math.max(1, bucketDates.length - 1)) * 0.75;
        return momentum * (0.85 + hashSeed * 0.08);
      });
      const weightSum = weights.reduce((a, b) => a + b, 0);

      if (weightSum > 0) {
        let remViews = targetViews;
        let remLikes = targetLikes;
        let remComments = targetComments;
        let remShares = targetShares;

        const lastActiveIdx = weights.reduce((acc, w, idx) => (w > 0 ? idx : acc), 0);
        for (let idx = 0; idx < bucketDates.length; idx++) {
          if (weights[idx] <= 0) continue;
          const isLast = idx === lastActiveIdx;
          const share = weights[idx] / weightSum;
          const dv = isLast ? remViews : Math.round(targetViews * share);
          const dl = isLast ? remLikes : Math.round(targetLikes * share);
          const dc = isLast ? remComments : Math.round(targetComments * share);
          const ds = isLast ? remShares : Math.round(targetShares * share);

          remViews = Math.max(0, remViews - dv);
          remLikes = Math.max(0, remLikes - dl);
          remComments = Math.max(0, remComments - dc);
          remShares = Math.max(0, remShares - ds);

          trendPoints[idx].views += dv;
          trendPoints[idx].likes += dl;
          trendPoints[idx].comments += dc;
          trendPoints[idx].shares += ds;
        }
      }
    }

    // Add real user-generated likes, comments, and shares on their exact timestamp buckets if not already weighted
    for (const l of this.db.likes) {
      if (!scopedVideoIds.has(l.video_id)) continue;
      const ms = new Date(l.created_at).getTime();
      const bIdx = bucketDates.findIndex((b) => ms >= b.startMs && ms <= b.endMs);
      if (bIdx >= 0) trendPoints[bIdx].likes = Math.max(trendPoints[bIdx].likes, 1);
    }

    for (const pt of trendPoints) {
      pt.interactions = pt.likes + pt.comments + pt.shares;
      pt.revenue_usd = cfg.ads_enabled
        ? Number((((pt.views / 1000) * effectiveRpm) + pt.views * 0.0003).toFixed(2))
        : 0;
    }

    // Topic Breakdown
    const topicMap = new Map<string, { video_count: number; views: number; likes: number; interactions: number }>();
    for (const v of topVideos) {
      const curr = topicMap.get(v.topic) ?? { video_count: 0, views: 0, likes: 0, interactions: 0 };
      curr.video_count += 1;
      curr.views += v.views_count;
      curr.likes += v.likes_count;
      curr.interactions += v.interactions;
      topicMap.set(v.topic, curr);
    }
    const topicBreakdown: AnalyticsTopicBreakdown[] = Array.from(topicMap.entries())
      .map(([topic, stats]) => ({
        topic,
        video_count: stats.video_count,
        views: stats.views,
        likes: stats.likes,
        interactions: stats.interactions,
        engagement_rate_pct: stats.views > 0 ? Number(((stats.interactions / stats.views) * 100).toFixed(2)) : 0,
        views_share_pct: totalViews > 0 ? Number(((stats.views / totalViews) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.views - a.views);

    // Language Breakdown
    const langMap = new Map<LanguageCode, { video_count: number; views: number }>();
    for (const v of topVideos) {
      const l = v.language || 'uz';
      const curr = langMap.get(l) ?? { video_count: 0, views: 0 };
      curr.video_count += 1;
      curr.views += v.views_count;
      langMap.set(l, curr);
    }
    const languageBreakdown: AnalyticsLanguageBreakdown[] = Array.from(langMap.entries())
      .map(([language, stats]) => ({
        language,
        video_count: stats.video_count,
        views: stats.views,
        views_share_pct: totalViews > 0 ? Number(((stats.views / totalViews) * 100).toFixed(1)) : 0,
      }))
      .sort((a, b) => b.views - a.views);

    // Aggregate 20-bucket retention / replay curve
    const retentionCurve = Array.from({ length: 20 }, (_, idx) => {
      if (scopedVideos.length === 0) return 0;
      const sum = scopedVideos.reduce((acc, v) => acc + (v.heatmap_buckets[idx] ?? 20), 0);
      return Math.round(sum / scopedVideos.length);
    });
    let peakIdx = 0;
    for (let i = 1; i < retentionCurve.length; i++) {
      if (retentionCurve[i] > retentionCurve[peakIdx]) peakIdx = i;
    }

    return {
      scope,
      range,
      summary: {
        video_count: topVideos.length,
        total_views: totalViews,
        total_likes: totalLikes,
        total_comments: totalComments,
        total_shares: totalShares,
        total_interactions: totalInteractions,
        engagement_rate_pct: engagementRatePct,
        estimated_revenue_usd: totalRevenue,
        ad_impressions: totalImpressions,
        ctr_pct: ctrPct,
        avg_duration_sec: avgDuration,
      },
      trend_points: trendPoints,
      topic_breakdown: topicBreakdown,
      language_breakdown: languageBreakdown,
      retention_curve: retentionCurve,
      peak_retention_pct_range: [peakIdx * 5, (peakIdx + 1) * 5],
      top_videos: topVideos,
    };
  }
}

export const store = new GiosStore();

