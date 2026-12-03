-- GIO.S PostgreSQL 18 Production Schema
-- Target: AWS EC2 Ubuntu / PostgreSQL 18
-- Design: Immutable User UUID + Mutable UNIQUE Username + Honest Engagement + Dual-Mode Ads

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Users & Identity (immutable id, mutable UNIQUE username)
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username        VARCHAR(24) NOT NULL,
    display_name    VARCHAR(80) NOT NULL,
    email           VARCHAR(255) UNIQUE,
    password_hash   TEXT NOT NULL,
    role            VARCHAR(20) NOT NULL DEFAULT 'creator' CHECK (role IN ('viewer', 'creator', 'sponsor', 'admin')),
    bio             TEXT NOT NULL DEFAULT '',
    avatar_url      TEXT NOT NULL DEFAULT '',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username_lower ON users (LOWER(username));

CREATE TABLE IF NOT EXISTS username_history (
    id              BIGSERIAL PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    old_username    VARCHAR(24) NOT NULL,
    new_username    VARCHAR(24) NOT NULL,
    changed_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. API Keys (Open Source Core vs Commercial Tier Separation)
CREATE TABLE IF NOT EXISTS api_keys (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(64) NOT NULL,
    key_prefix      VARCHAR(16) NOT NULL,
    key_hash        CHAR(64) NOT NULL UNIQUE,
    edition_tier    VARCHAR(20) NOT NULL DEFAULT 'open_source' CHECK (edition_tier IN ('open_source', 'commercial')),
    scopes          TEXT[] NOT NULL DEFAULT ARRAY['feed:read'],
    last_used_at    TIMESTAMPTZ,
    revoked_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys (user_id) WHERE revoked_at IS NULL;

-- 3. Videos & Media Inspection Metadata (linked to media/{video_id}/report.json + thumb.jpg)
CREATE TABLE IF NOT EXISTS videos (
    video_id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id               UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title                   VARCHAR(180) NOT NULL,
    caption                 TEXT NOT NULL DEFAULT '',
    topic                   VARCHAR(48) NOT NULL DEFAULT 'architecture',
    media_url               TEXT NOT NULL,
    thumb_url               TEXT NOT NULL,
    duration_sec            NUMERIC(8,2) NOT NULL DEFAULT 30.00,
    views_count             BIGINT NOT NULL DEFAULT 0,
    likes_count             BIGINT NOT NULL DEFAULT 0,
    comments_count          BIGINT NOT NULL DEFAULT 0,
    shares_count            BIGINT NOT NULL DEFAULT 0,
    most_replayed_start_sec NUMERIC(8,2) NOT NULL DEFAULT 0.00,
    most_replayed_end_sec   NUMERIC(8,2) NOT NULL DEFAULT 5.00,
    heatmap_buckets         JSONB NOT NULL DEFAULT '[]'::jsonb,
    inspect_report          JSONB NOT NULL DEFAULT '{}'::jsonb,
    status                  VARCHAR(20) NOT NULL DEFAULT 'published' CHECK (status IN ('processing', 'published', 'archived')),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_videos_feed_rank ON videos (status, created_at DESC, author_id, topic);

-- 4. Honest Likes (1 User = 1 Like enforced at DB level)
CREATE TABLE IF NOT EXISTS likes (
    id          BIGSERIAL PRIMARY KEY,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    video_id    UUID NOT NULL REFERENCES videos(video_id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_likes_user_video UNIQUE (user_id, video_id)
);

-- 5. Honest View Log (backs Redis deduplication window)
CREATE TABLE IF NOT EXISTS video_views (
    id              BIGSERIAL PRIMARY KEY,
    video_id        UUID NOT NULL REFERENCES videos(video_id) ON DELETE CASCADE,
    viewer_key      VARCHAR(128) NOT NULL,
    watched_sec     NUMERIC(8,2) NOT NULL DEFAULT 0.00,
    replayed_bucket INT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_video_views_dedup ON video_views (video_id, viewer_key, created_at DESC);

-- 6. Comments & Shares
CREATE TABLE IF NOT EXISTS comments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    video_id    UUID NOT NULL REFERENCES videos(video_id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body        TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_video ON comments (video_id, created_at DESC);

CREATE TABLE IF NOT EXISTS shares (
    id          BIGSERIAL PRIMARY KEY,
    video_id    UUID NOT NULL REFERENCES videos(video_id) ON DELETE CASCADE,
    user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    channel     VARCHAR(32) NOT NULL DEFAULT 'copy_link',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Sponsor Brands, In-Feed Banners & Mid-Roll Campaigns (Commercial Module)
CREATE TABLE IF NOT EXISTS sponsor_campaigns (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand_name      VARCHAR(80) NOT NULL,
    headline        VARCHAR(160) NOT NULL,
    body_copy       TEXT NOT NULL DEFAULT '',
    cta_label       VARCHAR(48) NOT NULL DEFAULT 'Explore',
    target_url      TEXT NOT NULL,
    visual_url      TEXT NOT NULL DEFAULT '',
    placement       VARCHAR(24) NOT NULL CHECK (placement IN ('feed_card', 'midroll')),
    midroll_mode    VARCHAR(24) NOT NULL DEFAULT 'soft_card' CHECK (midroll_mode IN ('soft_card', 'pause_overlay')),
    status          VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'ended')),
    impressions     BIGINT NOT NULL DEFAULT 0,
    clicks          BIGINT NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ad_events (
    id              BIGSERIAL PRIMARY KEY,
    campaign_id     UUID NOT NULL REFERENCES sponsor_campaigns(id) ON DELETE CASCADE,
    video_id        UUID REFERENCES videos(video_id) ON DELETE SET NULL,
    viewer_key      VARCHAR(128) NOT NULL,
    event_type      VARCHAR(24) NOT NULL CHECK (event_type IN ('impression', 'click', 'midroll_complete')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ad_events_campaign ON ad_events (campaign_id, event_type, created_at DESC);
