import type {
  AnalyticsOverview,
  AnalyticsRange,
  AnalyticsScope,
  ApiKeyRecord,
  BlueprintFile,
  CommentItem,
  EditionMode,
  FeedEntry,
  LanguageCode,
  MidrollMode,
  MonetizationConfig,
  MonetizationDashboard,
  SponsorCampaign,
  UserPublic,
  VideoItem,
} from '../types/gios';

// Public domain metadata and optional split-origin override (defaults to same-origin)
export const PUBLIC_APP_URL = (
  import.meta.env.VITE_PUBLIC_APP_URL || 'https://asilbek-011.duckdns.org'
).replace(/\/$/, '');
export const API_ORIGIN = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '');

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith('/') ? path : `/${path}`}`;
}

export function resolveMediaUrl(path?: string): string {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/uploads/') && API_ORIGIN) {
    return `${API_ORIGIN}${path}`;
  }
  return path;
}

// Auth Bearer token strictly held in JS memory (never localStorage/sessionStorage)
let memoryToken: string | null = null;
let tokenRefresher: (() => Promise<string | null>) | null = null;
const memorySessionId = `gs_${Math.random().toString(36).slice(2, 12)}`;

function getStableViewerClientId(): string {
  try {
    const key = 'gios_viewer_cid';
    const existing = window.localStorage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) {
      return existing;
    }
    const created = `cid_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return memorySessionId;
  }
}

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function setTokenRefresher(fn: (() => Promise<string | null>) | null): void {
  tokenRefresher = fn;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

export function getViewerSessionId(): string {
  return memorySessionId;
}

async function request<T>(path: string, init: RequestInit = {}, retried = false): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  const res = await fetch(resolveApiUrl(path), { ...init, headers });
  if (res.status === 401 && !retried && path !== '/api/auth/google' && tokenRefresher) {
    const refreshed = await tokenRefresher().catch(() => null);
    if (refreshed) {
      memoryToken = refreshed;
      return request<T>(path, init, true);
    }
    memoryToken = null;
  }
  if (res.status === 204) {
    return {} as T;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getFeed(topic = 'all', resetSeen = false, lang?: LanguageCode) {
    const q = new URLSearchParams({
      session_id: memorySessionId,
      topic,
      ...(lang ? { lang } : {}),
      ...(resetSeen ? { reset_seen: '1' } : {}),
    });
    return request<{ entries: FeedEntry[]; seen_count: number; reset_applied: boolean }>(`/api/feed?${q.toString()}`);
  },

  loginWithGoogle(idToken: string) {
    return request<{ token: string; user: UserPublic }>('/api/auth/google', {
      method: 'POST',
      body: JSON.stringify({ id_token: idToken }),
    });
  },

  uploadVideoMedia(
    file: File,
    onProgress?: (pct: number) => void,
  ): Promise<{ media_url: string; size_bytes: number; container: string }> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', resolveApiUrl('/api/videos/media'), true);
      if (memoryToken) {
        xhr.setRequestHeader('Authorization', `Bearer ${memoryToken}`);
      }
      const contentType = file.type && file.type.startsWith('video/') ? file.type : 'application/octet-stream';
      xhr.setRequestHeader('Content-Type', contentType);
      xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onProgress?.(Math.min(92, Math.round((ev.loaded / ev.total) * 92)));
        }
      };

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}') as {
            media_url?: string;
            size_bytes?: number;
            container?: string;
            error?: string;
          };
          if (xhr.status >= 200 && xhr.status < 300 && parsed.media_url) {
            onProgress?.(95);
            resolve({
              media_url: parsed.media_url,
              size_bytes: parsed.size_bytes ?? file.size,
              container: parsed.container ?? 'mp4',
            });
          } else {
            reject(new Error(parsed.error || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error(`Upload failed (${xhr.status})`));
        }
      };

      xhr.onerror = () => reject(new Error('Network error while uploading video.'));
      xhr.send(file);
    });
  },

  publishVideo(payload: {
    title: string;
    caption: string;
    hashtags: string[];
    topic: string;
    language: LanguageCode;
    media_url: string;
    duration_sec: number;
    resolution: string;
    container: string;
  }) {
    return request<{ video: VideoItem }>('/api/videos', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  checkUsername(username: string, excludeId?: string) {
    const q = new URLSearchParams({ username, ...(excludeId ? { excludeId } : {}) });
    return request<{ valid: boolean; available: boolean }>(`/api/users/check-username?${q.toString()}`);
  },

  updateUsername(username: string) {
    return request<{ user: UserPublic; token: string }>('/api/users/username', {
      method: 'PATCH',
      body: JSON.stringify({ username }),
    });
  },

  listKeys() {
    return request<{ keys: ApiKeyRecord[]; edition: EditionMode }>('/api/keys');
  },

  createKey(name: string, editionTier: EditionMode, scopes: string[]) {
    return request<{ record: ApiKeyRecord; plaintext: string }>('/api/keys', {
      method: 'POST',
      body: JSON.stringify({ name, edition_tier: editionTier, scopes }),
    });
  },

  revokeKey(id: string) {
    return request<{ revoked: boolean }>(`/api/keys/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  toggleLike(videoId: string) {
    return request<{ liked: boolean; likes_count: number }>(`/api/videos/${encodeURIComponent(videoId)}/like`, {
      method: 'POST',
    });
  },

  recordView(videoId: string, opts?: { countView?: boolean; replayedBucket?: number }) {
    return request<{
      counted: boolean;
      views_count: number;
      most_replayed_start_sec: number;
      most_replayed_end_sec: number;
      heatmap_buckets: number[];
    }>(`/api/videos/${encodeURIComponent(videoId)}/view`, {
      method: 'POST',
      body: JSON.stringify({
        session_id: memorySessionId,
        client_id: getStableViewerClientId(),
        count_view: opts?.countView !== false,
        replayed_bucket: opts?.replayedBucket,
      }),
    });
  },

  listComments(videoId: string) {
    return request<{ comments: CommentItem[] }>(`/api/videos/${encodeURIComponent(videoId)}/comments`);
  },

  addComment(videoId: string, body: string) {
    return request<{ comment: CommentItem; comments_count: number }>(
      `/api/videos/${encodeURIComponent(videoId)}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({ body }),
      },
    );
  },

  recordShare(videoId: string, channel: string) {
    return request<{ shares_count: number }>(`/api/videos/${encodeURIComponent(videoId)}/share`, {
      method: 'POST',
      body: JSON.stringify({ channel }),
    });
  },

  getMonetizationConfig() {
    return request<{ config: MonetizationConfig }>('/api/monetization/config');
  },

  getMonetizationDashboard() {
    return request<MonetizationDashboard>('/api/monetization/dashboard');
  },

  getAnalytics(range: AnalyticsRange = '7d', scope: AnalyticsScope = 'all') {
    const q = new URLSearchParams({ range, scope });
    return request<AnalyticsOverview>(`/api/analytics?${q.toString()}`);
  },

  updateMonetizationConfig(config: MonetizationConfig) {
    return request<{ config: MonetizationConfig; dashboard: MonetizationDashboard }>('/api/monetization/config', {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  trackMonetizationEvent(eventType: 'impression' | 'click' | 'in_video_complete', videoId?: string) {
    return request<{ tracked: boolean }>('/api/monetization/track', {
      method: 'POST',
      body: JSON.stringify({ event_type: eventType, video_id: videoId }),
    });
  },

  listCampaigns() {
    return request<{ campaigns: SponsorCampaign[]; ads_enabled: boolean }>('/api/ads/campaigns');
  },

  getBlueprints() {
    return request<{ files: BlueprintFile[] }>('/api/blueprints');
  },
};
