import crypto from 'crypto';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type {
  BlueprintFile,
  EditionMode,
  LanguageCode,
  MidrollMode,
  MonetizationConfig,
  UserPublic,
} from './src/types/gios.ts';
import { store } from './server/store.ts';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);
const PUBLIC_APP_URL = (process.env.APP_URL || 'https://asilbek-011.duckdns.org').replace(/\/$/, '');
const PUBLIC_HOST = (() => {
  try {
    return new URL(PUBLIC_APP_URL).host;
  } catch {
    return 'asilbek-011.duckdns.org';
  }
})();
const ALLOWED_HOSTS = new Set<string>([
  PUBLIC_HOST,
  'asilbek-011.duckdns.org',
  'localhost:3000',
  '127.0.0.1:3000',
]);
function loadOrCreateJwtSecret(): string {
  const fromEnv = process.env.GIO_JWT_SECRET?.trim();
  if (fromEnv && fromEnv.length >= 16) return fromEnv;
  const secretDir = path.resolve(process.cwd(), 'data');
  const secretFile = path.join(secretDir, '.jwt-secret');
  try {
    if (fs.existsSync(secretFile)) {
      const saved = fs.readFileSync(secretFile, 'utf-8').trim();
      if (saved.length >= 32) return saved;
    }
    fs.mkdirSync(secretDir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const JWT_SECRET = loadOrCreateJwtSecret();
const EDITION: EditionMode = process.env.GIO_EDITION === 'open_source' ? 'open_source' : 'commercial';
const ENABLE_ADS = process.env.GIO_ENABLE_ADS !== 'false' && EDITION === 'commercial';
const DEPLOY_ROOT = path.resolve(process.cwd(), 'deploy');
const UPLOADS_DIR = path.resolve(process.cwd(), 'data', 'uploads');
const FIREBASE_CONFIG = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf-8'),
) as { projectId: string };

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedCerts: Record<string, string> = {};
let certsExpiresAtMs = 0;

async function getFirebasePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && now < certsExpiresAtMs && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(GOOGLE_CERTS_URL);
  if (!resp.ok) {
    throw new Error('Failed to fetch Google Firebase public keys.');
  }
  const json = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const match = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = match ? Number(match[1]) : 3600;
  cachedCerts = json;
  certsExpiresAtMs = now + maxAgeSec * 1000;
  return cachedCerts;
}

async function verifyFirebaseIdToken(
  idToken: string,
): Promise<{ uid: string; email: string; name?: string } | null> {
  const parts = idToken.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    exp?: number;
    iat?: number;
    auth_time?: number;
  };
  try {
    header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8'));
    payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8'));
  } catch {
    return null;
  }

  if (header.alg !== 'RS256' || !header.kid) return null;
  let certs = await getFirebasePublicCerts(false);
  if (!certs[header.kid]) {
    certs = await getFirebasePublicCerts(true);
  }
  const certPem = certs[header.kid];
  if (!certPem) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const validSig = verifier.verify(certPem, Buffer.from(sigB64, 'base64url'));
  if (!validSig) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const projectId = FIREBASE_CONFIG.projectId;
  if (payload.aud !== projectId) return null;
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) return null;
  if (typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) return null;
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) return null;
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) return null;
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) return null;
  if (typeof payload.email !== 'string' || !payload.email || payload.email_verified !== true) return null;

  return {
    uid: payload.sub,
    email: payload.email,
    name: typeof payload.name === 'string' ? payload.name : undefined,
  };
}

interface AuthPayload {
  uid: string;
  username: string;
  exp: number;
}

interface AuthedRequest extends Request {
  authUser?: UserPublic;
}

function signToken(user: UserPublic): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(
    JSON.stringify({
      uid: user.id,
      username: user.username,
      exp: Math.floor(Date.now() / 1000) + 7 * 24 * 3600,
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${sig}`;
}

function verifyToken(token: string): AuthPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, payload, sig] = parts;
  const expected = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as AuthPayload;
    if (!parsed.uid || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearerUser(req: Request): UserPublic | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const payload = verifyToken(authHeader.slice(7));
  if (!payload) return null;
  return store.getUserById(payload.uid);
}

function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const user = extractBearerUser(req);
  if (user) req.authUser = user;
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const user = extractBearerUser(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  req.authUser = user;
  next();
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafePublicHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function sanitizeAdSnippet(raw: string): string {
  const trimmed = raw.trim().slice(0, 4000);
  if (!trimmed) return '';
  // Strip inline event handlers and javascript:/data: URIs while preserving <ins> and external <script src="https://...">
  return trimmed
    .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, '')
    .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, '')
    .replace(/javascript\s*:/gi, 'blocked:')
    .replace(/<iframe\b[^>]*>.*?<\/iframe>/gis, '')
    .replace(/<script\b(?![^>]*\bsrc\s*=\s*['"]https:\/\/)[^>]*>[\s\S]*?<\/script>/gi, '');
}

function readDeployFile(relPath: string): string {
  const resolved = path.resolve(DEPLOY_ROOT, relPath);
  if (!resolved.startsWith(DEPLOY_ROOT + path.sep)) {
    throw new Error('Invalid blueprint path');
  }
  return fs.readFileSync(resolved, 'utf-8');
}

async function startServer() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      next();
    },
    express.static(UPLOADS_DIR),
  );

  // Explicit same-host + configured domain origin allowlist (never wildcard CORS on authenticated APIs)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
    const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;
    if (origin) {
      try {
        const originHost = new URL(origin).host;
        if ((host && originHost === host) || ALLOWED_HOSTS.has(originHost)) {
          res.setHeader('Access-Control-Allow-Origin', origin);
          res.setHeader('Access-Control-Allow-Credentials', 'true');
          res.setHeader('Vary', 'Origin');
        }
      } catch {
        // ignore malformed origin
      }
    }
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key, X-File-Name');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      domain: PUBLIC_APP_URL,
      edition: EDITION,
      ads_enabled: ENABLE_ADS,
    });
  });

  // Google Account / Gmail Auth & Mutable UNIQUE Username
  app.post('/api/auth/google', async (req, res) => {
    const { id_token } = req.body ?? {};
    if (typeof id_token !== 'string' || !id_token) {
      res.status(400).json({ error: 'Firebase Google ID token is required.' });
      return;
    }
    try {
      const verified = await verifyFirebaseIdToken(id_token);
      if (!verified) {
        res.status(401).json({ error: 'Invalid or unverified Google account token.' });
        return;
      }
      const user = store.upsertGoogleUser({
        firebaseUid: verified.uid,
        email: verified.email,
        displayName: verified.name,
      });
      res.json({ token: signToken(user), user });
    } catch {
      res.status(401).json({ error: 'Google token verification failed.' });
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.authUser });
  });

  app.get('/api/users/check-username', (req, res) => {
    const candidate = typeof req.query.username === 'string' ? req.query.username : '';
    const exclude = typeof req.query.excludeId === 'string' ? req.query.excludeId : undefined;
    const valid = /^[a-z0-9_.]{3,24}$/.test(candidate.trim().toLowerCase());
    const available = valid && store.isUsernameAvailable(candidate, exclude);
    res.json({ valid, available });
  });

  app.patch('/api/users/username', requireAuth, (req: AuthedRequest, res) => {
    const { username } = req.body ?? {};
    if (typeof username !== 'string') {
      res.status(400).json({ error: 'Username is required.' });
      return;
    }
    const result = store.updateUsername(req.authUser!.id, username);
    if (result.error || !result.user) {
      res.status(409).json({ error: result.error || 'Update failed.' });
      return;
    }
    res.json({ user: result.user, token: signToken(result.user) });
  });

  // Scoped API Keys (Open Source vs Commercial)
  app.get('/api/keys', requireAuth, (req: AuthedRequest, res) => {
    res.json({ keys: store.listApiKeys(req.authUser!.id), edition: EDITION });
  });

  app.post('/api/keys', requireAuth, (req: AuthedRequest, res) => {
    const { name, edition_tier, scopes } = req.body ?? {};
    const tier: EditionMode = edition_tier === 'commercial' && EDITION === 'commercial' ? 'commercial' : 'open_source';
    const cleanScopes = Array.isArray(scopes) ? scopes.filter((s): s is string => typeof s === 'string') : ['feed:read'];
    const created = store.createApiKey(req.authUser!.id, typeof name === 'string' ? name : 'API Key', tier, cleanScopes);
    res.status(201).json(created);
  });

  app.delete('/api/keys/:id', requireAuth, (req: AuthedRequest, res) => {
    const ok = store.revokeApiKey(req.authUser!.id, req.params.id);
    if (!ok) {
      res.status(404).json({ error: 'API key not found or already revoked.' });
      return;
    }
    res.json({ revoked: true });
  });

  // Video Media Upload & Publishing
  app.post(
    '/api/videos/media',
    requireAuth,
    express.raw({ type: ['video/*', 'application/octet-stream', 'application/mp4'], limit: '120mb' }),
    async (req: AuthedRequest, res) => {
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        res.status(400).json({ error: 'Empty video file payload.' });
        return;
      }
      const rawContentType = String(req.headers['content-type'] || '').toLowerCase();
      const rawName = String(req.headers['x-file-name'] || '').toLowerCase();
      let ext: 'mp4' | 'webm' | 'mov' | 'm4v' | null = null;
      if (rawContentType.includes('webm') || rawName.endsWith('.webm')) ext = 'webm';
      else if (rawContentType.includes('quicktime') || rawName.endsWith('.mov')) ext = 'mov';
      else if (rawContentType.includes('m4v') || rawName.endsWith('.m4v')) ext = 'm4v';
      else if (rawContentType.startsWith('video/') || rawName.endsWith('.mp4')) ext = 'mp4';

      if (!ext) {
        res.status(400).json({ error: 'Unsupported video format. Please choose MP4, MOV, M4V, or WebM.' });
        return;
      }

      const fileName = `${crypto.randomUUID()}.${ext}`;
      const dest = path.resolve(UPLOADS_DIR, fileName);
      if (!dest.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload destination.' });
        return;
      }

      await fs.promises.writeFile(dest, req.body);
      res.status(201).json({
        media_url: `/uploads/${fileName}`,
        size_bytes: req.body.length,
        container: ext,
      });
    },
  );

  app.post('/api/videos', requireAuth, (req: AuthedRequest, res) => {
    const { title, caption, hashtags, topic, language, media_url, duration_sec, resolution, container } = req.body ?? {};
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 140) {
      res.status(400).json({ error: 'Video title is required (1–140 chars).' });
      return;
    }
    if (typeof media_url !== 'string' || !/^\/uploads\/[a-zA-Z0-9_-]+\.(mp4|webm|mov|m4v)$/.test(media_url)) {
      res.status(400).json({ error: 'Valid uploaded video URL is required.' });
      return;
    }
    const allowedTopics = new Set(['architecture', 'craft', 'nature', 'culinary', 'design']);
    const cleanTopic = typeof topic === 'string' && allowedTopics.has(topic) ? topic : 'design';
    const allowedLangs = new Set(['uz', 'kg', 'ru', 'en']);
    const cleanLang: LanguageCode =
      typeof language === 'string' && allowedLangs.has(language) ? (language as LanguageCode) : 'uz';

    const cleanTags: string[] = Array.isArray(hashtags)
      ? hashtags
          .filter((tag): tag is string => typeof tag === 'string')
          .map((tag) => {
            const stripped = tag.trim().replace(/^#+/, '').replace(/[^\p{L}\p{N}_]/gu, '').slice(0, 30);
            return stripped ? `#${stripped.toLowerCase()}` : '';
          })
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const cleanResolution =
      typeof resolution === 'string' && /^\d{2,4}x\d{2,4}$/.test(resolution) ? resolution : '1080x1920';
    const cleanContainer =
      typeof container === 'string' && /^(mp4|webm|mov|m4v)$/.test(container) ? container : 'mp4';

    const video = store.createVideo(req.authUser!, {
      title: title.trim(),
      caption: typeof caption === 'string' ? caption.trim().slice(0, 400) : '',
      hashtags: cleanTags,
      topic: cleanTopic,
      language: cleanLang,
      media_url,
      duration_sec: typeof duration_sec === 'number' && Number.isFinite(duration_sec) ? duration_sec : 15,
      resolution: cleanResolution,
      container: cleanContainer,
    });
    res.status(201).json({ video });
  });

  // Anti-Fatigue Vertical Feed
  app.get('/api/feed', optionalAuth, (req: AuthedRequest, res) => {
    const sessionId = typeof req.query.session_id === 'string' ? req.query.session_id : 'anon';
    const topic = typeof req.query.topic === 'string' ? req.query.topic : 'all';
    const rawLang = typeof req.query.lang === 'string' ? req.query.lang : undefined;
    const preferredLang: LanguageCode | undefined =
      rawLang === 'uz' || rawLang === 'kg' || rawLang === 'ru' || rawLang === 'en' ? rawLang : undefined;
    const resetSeen = req.query.reset_seen === '1';
    const viewerKey = req.authUser ? req.authUser.id : `sess:${sessionId}`;

    const feed = store.getAntiFatigueFeed({
      viewerKey,
      userId: req.authUser?.id,
      topic,
      preferredLang,
      resetSeen,
      enableAds: ENABLE_ADS,
    });
    res.json(feed);
  });

  // Honest 1-User-1-Like Toggle
  app.post('/api/videos/:id/like', requireAuth, (req: AuthedRequest, res) => {
    const result = store.toggleLike(req.authUser!.id, req.params.id);
    if (!result) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    res.json(result);
  });

  // Honest 1-View Deduplication + Most Replayed Bucket Update
  app.post('/api/videos/:id/view', optionalAuth, (req: AuthedRequest, res) => {
    const { session_id, client_id, count_view, replayed_bucket } = req.body ?? {};
    const stableAnon =
      typeof client_id === 'string' && /^[a-zA-Z0-9_-]{6,64}$/.test(client_id)
        ? client_id
        : typeof session_id === 'string' && session_id
          ? session_id
          : req.ip || 'anon';
    const viewerKey = req.authUser ? req.authUser.id : `anon:${stableAnon}:${req.ip || '0'}`;
    const bucketNum = typeof replayed_bucket === 'number' ? Math.floor(replayed_bucket) : undefined;
    const result = store.recordView(req.params.id, viewerKey, {
      countView: count_view !== false,
      replayedBucket: bucketNum,
    });
    if (!result) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    res.json(result);
  });

  // Comments & Shares
  app.get('/api/videos/:id/comments', (req, res) => {
    res.json({ comments: store.listComments(req.params.id) });
  });

  app.post('/api/videos/:id/comments', requireAuth, (req: AuthedRequest, res) => {
    const { body } = req.body ?? {};
    if (typeof body !== 'string') {
      res.status(400).json({ error: 'Comment text is required.' });
      return;
    }
    const result = store.addComment(req.params.id, req.authUser!, body);
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.status(201).json(result);
  });

  app.post('/api/videos/:id/share', optionalAuth, (req: AuthedRequest, res) => {
    const { channel } = req.body ?? {};
    const result = store.recordShare(req.params.id, req.authUser?.id ?? null, typeof channel === 'string' ? channel : 'copy_link');
    if (!result) {
      res.status(404).json({ error: 'Video not found.' });
      return;
    }
    res.json(result);
  });

  // Sponsor & Mid-Roll Advertising Engine
  app.get('/api/ads/campaigns', (_req, res) => {
    res.json({ campaigns: store.listCampaigns(), ads_enabled: ENABLE_ADS });
  });

  app.get('/api/ads/midroll', (req, res) => {
    if (!ENABLE_ADS) {
      res.status(204).end();
      return;
    }
    const idx = Number(req.query.index || 0);
    const campaign = store.getMidrollCampaign(Number.isFinite(idx) ? idx : 0);
    if (!campaign) {
      res.status(204).end();
      return;
    }
    res.json({ campaign });
  });

  app.post('/api/ads/campaigns', requireAuth, (req: AuthedRequest, res) => {
    const { brand_name, headline, body_copy, cta_label, target_url, placement, midroll_mode } = req.body ?? {};
    if (typeof brand_name !== 'string' || typeof headline !== 'string' || !brand_name.trim() || !headline.trim()) {
      res.status(400).json({ error: 'Brand name and headline are required.' });
      return;
    }
    const cleanUrl = typeof target_url === 'string' && isSafeHttpUrl(target_url) ? target_url : 'https://example.com';
    const campaign = store.createCampaign({
      brand_name,
      headline,
      body_copy: typeof body_copy === 'string' ? body_copy : '',
      cta_label: typeof cta_label === 'string' ? cta_label : 'Learn More',
      target_url: cleanUrl,
      placement: placement === 'feed_card' ? 'feed_card' : 'midroll',
      midroll_mode: midroll_mode === 'pause_overlay' ? 'pause_overlay' : 'soft_card',
    });
    res.status(201).json({ campaign });
  });

  app.patch('/api/ads/campaigns/:id', requireAuth, (req: AuthedRequest, res) => {
    const { toggle_status, midroll_mode } = req.body ?? {};
    let updated = null;
    if (toggle_status) {
      updated = store.toggleCampaignStatus(req.params.id);
    } else if (midroll_mode === 'soft_card' || midroll_mode === 'pause_overlay') {
      updated = store.updateCampaignMidrollMode(req.params.id, midroll_mode as MidrollMode);
    }
    if (!updated) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    res.json({ campaign: updated });
  });

  // YouTube Studio-style Monetization, AdSense / Monetag / Plugin Engine & Pacing Controls
  app.get('/api/monetization/config', (_req, res) => {
    res.json({ config: store.getMonetizationConfig() });
  });

  app.get('/api/monetization/dashboard', optionalAuth, (req: AuthedRequest, res) => {
    res.json(store.getMonetizationDashboard(req.authUser?.id));
  });

  app.get('/api/analytics', optionalAuth, (req: AuthedRequest, res) => {
    const rawRange = typeof req.query.range === 'string' ? req.query.range : '7d';
    const range = rawRange === '30d' || rawRange === 'all' ? rawRange : '7d';
    const scope = req.query.scope === 'mine' && req.authUser ? 'mine' : 'all';
    res.json(
      store.getAnalyticsOverview({
        userId: req.authUser?.id,
        scope,
        range,
      }),
    );
  });

  app.put('/api/monetization/config', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const current = store.getMonetizationConfig();

    const intervalRaw = Number(body.feed_interval);
    const feedInterval =
      Number.isFinite(intervalRaw) && intervalRaw >= 1 && intervalRaw <= 20
        ? Math.round(intervalRaw)
        : current.feed_interval;

    const triggerRaw = Number(body.in_video_trigger_pct);
    const triggerPct =
      Number.isFinite(triggerRaw) && triggerRaw >= 15 && triggerRaw <= 85
        ? Math.round(triggerRaw)
        : current.in_video_trigger_pct;

    const rpmRaw = Number(body.estimated_rpm_usd);
    const rpmUsd =
      Number.isFinite(rpmRaw) && rpmRaw >= 0.1 && rpmRaw <= 25
        ? Number(rpmRaw.toFixed(2))
        : current.estimated_rpm_usd;

    const rawAdsense = body.adsense ?? {};
    const cleanClientId =
      typeof rawAdsense.client_id === 'string' ? rawAdsense.client_id.trim().slice(0, 40) : current.adsense.client_id;
    if (rawAdsense.enabled && cleanClientId && !/^ca-pub-\d{10,20}$/.test(cleanClientId)) {
      res.status(400).json({ error: 'Invalid Google AdSense Publisher ID (expected ca-pub-XXXXXXXXXXXXXXXX).' });
      return;
    }

    const rawMonetag = body.monetag ?? {};
    const monetagUrl =
      typeof rawMonetag.script_url === 'string' ? rawMonetag.script_url.trim().slice(0, 300) : current.monetag.script_url;
    if (monetagUrl && !isSafePublicHttpsUrl(monetagUrl)) {
      res.status(400).json({ error: 'Monetag script URL must be a valid public https:// URL.' });
      return;
    }

    const rawCustom = body.custom_plugin ?? {};
    const customScriptUrl =
      typeof rawCustom.script_url === 'string'
        ? rawCustom.script_url.trim().slice(0, 300)
        : current.custom_plugin.script_url;
    if (customScriptUrl && !isSafePublicHttpsUrl(customScriptUrl)) {
      res.status(400).json({ error: 'Ad plugin script URL must be a valid public https:// URL.' });
      return;
    }
    const customFallbackUrl =
      typeof rawCustom.fallback_url === 'string' && isSafeHttpUrl(rawCustom.fallback_url.trim())
        ? rawCustom.fallback_url.trim().slice(0, 300)
        : current.custom_plugin.fallback_url;

    const updated: MonetizationConfig = {
      ads_enabled: typeof body.ads_enabled === 'boolean' ? body.ads_enabled : current.ads_enabled,
      feed_interval: feedInterval,
      in_video_enabled:
        typeof body.in_video_enabled === 'boolean' ? body.in_video_enabled : current.in_video_enabled,
      in_video_mode:
        body.in_video_mode === 'pause_overlay' || body.in_video_mode === 'soft_card'
          ? body.in_video_mode
          : current.in_video_mode,
      in_video_trigger_pct: triggerPct,
      estimated_rpm_usd: rpmUsd,
      adsense: {
        enabled: typeof rawAdsense.enabled === 'boolean' ? rawAdsense.enabled : current.adsense.enabled,
        client_id: cleanClientId,
        feed_slot_id:
          typeof rawAdsense.feed_slot_id === 'string'
            ? rawAdsense.feed_slot_id.replace(/\D/g, '').slice(0, 20)
            : current.adsense.feed_slot_id,
        in_video_slot_id:
          typeof rawAdsense.in_video_slot_id === 'string'
            ? rawAdsense.in_video_slot_id.replace(/\D/g, '').slice(0, 20)
            : current.adsense.in_video_slot_id,
      },
      monetag: {
        enabled: typeof rawMonetag.enabled === 'boolean' ? rawMonetag.enabled : current.monetag.enabled,
        zone_id:
          typeof rawMonetag.zone_id === 'string'
            ? rawMonetag.zone_id.replace(/\D/g, '').slice(0, 16)
            : current.monetag.zone_id,
        script_url: monetagUrl,
        format:
          rawMonetag.format === 'vignette' || rawMonetag.format === 'banner' || rawMonetag.format === 'in_page'
            ? rawMonetag.format
            : current.monetag.format,
      },
      custom_plugin: {
        enabled: typeof rawCustom.enabled === 'boolean' ? rawCustom.enabled : current.custom_plugin.enabled,
        plugin_name:
          typeof rawCustom.plugin_name === 'string'
            ? rawCustom.plugin_name.trim().slice(0, 60) || 'Custom Ad Plugin'
            : current.custom_plugin.plugin_name,
        script_url: customScriptUrl,
        snippet_html:
          typeof rawCustom.snippet_html === 'string'
            ? sanitizeAdSnippet(rawCustom.snippet_html)
            : current.custom_plugin.snippet_html,
        fallback_title:
          typeof rawCustom.fallback_title === 'string'
            ? rawCustom.fallback_title.trim().slice(0, 120)
            : current.custom_plugin.fallback_title,
        fallback_cta:
          typeof rawCustom.fallback_cta === 'string'
            ? rawCustom.fallback_cta.trim().slice(0, 32)
            : current.custom_plugin.fallback_cta,
        fallback_url: customFallbackUrl,
      },
      updated_at: new Date().toISOString(),
    };

    const saved = store.updateMonetizationConfig(updated);
    res.json({ config: saved, dashboard: store.getMonetizationDashboard(req.authUser?.id) });
  });

  app.post('/api/monetization/track', (req, res) => {
    const { event_type, video_id } = req.body ?? {};
    if (event_type !== 'impression' && event_type !== 'click' && event_type !== 'in_video_complete') {
      res.status(400).json({ error: 'Valid event_type is required.' });
      return;
    }
    store.trackMonetizationEvent(event_type, typeof video_id === 'string' ? video_id : undefined);
    res.json({ tracked: true });
  });

  app.post('/api/ads/track', (req, res) => {
    const { campaign_id, event_type, video_id } = req.body ?? {};
    if (
      typeof campaign_id !== 'string' ||
      (event_type !== 'impression' && event_type !== 'click' && event_type !== 'midroll_complete')
    ) {
      res.status(400).json({ error: 'Valid campaign_id and event_type required.' });
      return;
    }
    const updated = store.trackAdEvent(campaign_id, event_type);
    if (event_type === 'impression' || event_type === 'click') {
      store.trackMonetizationEvent(event_type, typeof video_id === 'string' ? video_id : undefined);
    }
    res.json({ campaign: updated ?? null, tracked: true });
  });

  // Production Blueprints Endpoint
  app.get('/api/blueprints', (_req, res) => {
    try {
      const files: BlueprintFile[] = [
        { id: 'postgres', title: 'PostgreSQL 18 Schema', path: 'deploy/postgres/001_schema.sql', language: 'sql', content: readDeployFile('postgres/001_schema.sql') },
        { id: 'go_api', title: 'Go API (Gin + pgx + Redis)', path: 'deploy/go-api/main.go', language: 'go', content: readDeployFile('go-api/main.go') },
        { id: 'go_mod', title: 'Go Module', path: 'deploy/go-api/go.mod', language: 'text', content: readDeployFile('go-api/go.mod') },
        { id: 'python_worker', title: 'Python FastAPI + video_inspect.py', path: 'deploy/python-worker/main.py', language: 'python', content: readDeployFile('python-worker/main.py') },
        { id: 'caddy', title: 'Caddy HTTPS Proxy', path: 'deploy/caddy/Caddyfile', language: 'caddyfile', content: readDeployFile('caddy/Caddyfile') },
        { id: 'systemd_web', title: 'Systemd Web Unit', path: 'deploy/systemd/gios-web.service', language: 'ini', content: readDeployFile('systemd/gios-web.service') },
        { id: 'systemd_go', title: 'Systemd Go Unit', path: 'deploy/systemd/gios-api.service', language: 'ini', content: readDeployFile('systemd/gios-api.service') },
        { id: 'systemd_py', title: 'Systemd Python Unit', path: 'deploy/systemd/gios-worker.service', language: 'ini', content: readDeployFile('systemd/gios-worker.service') },
        { id: 'guide', title: 'Server Deployment Guide', path: 'deploy/DEPLOYMENT_GUIDE.md', language: 'markdown', content: readDeployFile('DEPLOYMENT_GUIDE.md') },
      ];
      res.json({ files });
    } catch {
      res.status(500).json({ error: 'Failed to load blueprints.' });
    }
  });

  // Unmatched API routes return clean JSON 404 rather than HTML fallback
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Serve seed visual posters cleanly in both dev and production builds
  app.use(
    '/src/assets/images',
    express.static(path.resolve(process.cwd(), 'src', 'assets', 'images'), { maxAge: '7d' }),
  );

  // Vite dev middleware or static production serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '1d', index: false }));
    app.get('*', (_req, res) => {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `GIO.S full-stack server running on http://0.0.0.0:${PORT} (domain=${PUBLIC_APP_URL}, edition=${EDITION})`,
    );
  });
}

startServer();
