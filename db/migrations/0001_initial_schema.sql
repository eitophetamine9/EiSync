CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public."user" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  image TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public."session" (
  id TEXT PRIMARY KEY,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  token TEXT NOT NULL UNIQUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "userId" TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_session_user_id ON public."session" ("userId");

CREATE TABLE IF NOT EXISTS public."account" (
  id TEXT PRIMARY KEY,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "userId" TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "idToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMPTZ,
  "refreshTokenExpiresAt" TIMESTAMPTZ,
  scope TEXT,
  password TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_account_user_id ON public."account" ("userId");

CREATE TABLE IF NOT EXISTS public."verification" (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_verification_identifier ON public."verification" (identifier);

CREATE TABLE IF NOT EXISTS public.tracks_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL CHECK (source IN ('spotify', 'youtube')),
  source_id TEXT NOT NULL CHECK (LENGTH(source_id) BETWEEN 1 AND 128),
  youtube_video_id TEXT CHECK (youtube_video_id IS NULL OR LENGTH(youtube_video_id) BETWEEN 1 AND 64),
  title TEXT NOT NULL CHECK (LENGTH(title) BETWEEN 1 AND 500),
  artist TEXT NOT NULL CHECK (LENGTH(artist) BETWEEN 1 AND 300),
  duration_ms INTEGER NOT NULL CHECK (duration_ms >= 0),
  artwork_url TEXT CHECK (artwork_url IS NULL OR LENGTH(artwork_url) <= 2048),
  isrc TEXT CHECK (isrc IS NULL OR LENGTH(isrc) <= 32),
  mood_tags TEXT[] NOT NULL DEFAULT '{}',
  energy DOUBLE PRECISION CHECK (energy IS NULL OR (energy >= 0.0 AND energy <= 1.0)),
  bpm DOUBLE PRECISION CHECK (bpm IS NULL OR (bpm > 0.0 AND bpm <= 350.0)),
  raw_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  cached_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days'),
  CONSTRAINT uq_tracks_cache_source_id UNIQUE (source, source_id)
);

CREATE INDEX IF NOT EXISTS idx_tracks_cache_mood_tags ON public.tracks_cache USING GIN (mood_tags);
CREATE INDEX IF NOT EXISTS idx_tracks_cache_expires_at ON public.tracks_cache (source, expires_at);
CREATE INDEX IF NOT EXISTS idx_tracks_cache_isrc ON public.tracks_cache (isrc) WHERE isrc IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tracks_cache_energy_bpm ON public.tracks_cache (energy, bpm);
CREATE INDEX IF NOT EXISTS idx_tracks_cache_yt_match ON public.tracks_cache (youtube_video_id)
  WHERE youtube_video_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.user_track_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks_cache(id) ON DELETE CASCADE,
  mood_tags TEXT[] NOT NULL DEFAULT '{}',
  energy_override DOUBLE PRECISION CHECK (
    energy_override IS NULL OR (energy_override >= 0.0 AND energy_override <= 1.0)
  ),
  bpm_override DOUBLE PRECISION CHECK (
    bpm_override IS NULL OR (bpm_override > 0.0 AND bpm_override <= 350.0)
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_track_tags_user_track UNIQUE (user_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_user_track_tags_user_id ON public.user_track_tags (user_id);
CREATE INDEX IF NOT EXISTS idx_user_track_tags_track_id ON public.user_track_tags (track_id);
CREATE INDEX IF NOT EXISTS idx_user_track_tags_mood_tags ON public.user_track_tags USING GIN (mood_tags);

DROP TRIGGER IF EXISTS trg_user_track_tags_updated_at ON public.user_track_tags;
CREATE TRIGGER trg_user_track_tags_updated_at
  BEFORE UPDATE ON public.user_track_tags
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.user_library_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  track_id UUID NOT NULL REFERENCES public.tracks_cache(id) ON DELETE CASCADE,
  origin_playlist_url TEXT CHECK (origin_playlist_url IS NULL OR LENGTH(origin_playlist_url) <= 2048),
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_library_tracks_user_track UNIQUE (user_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_user_library_tracks_user_id ON public.user_library_tracks (user_id);
CREATE INDEX IF NOT EXISTS idx_user_library_tracks_track_id ON public.user_library_tracks (track_id);

CREATE TABLE IF NOT EXISTS public.vibe_presets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (LENGTH(TRIM(name)) BETWEEN 1 AND 80),
  mood_filters TEXT[] NOT NULL DEFAULT '{}',
  target_energy DOUBLE PRECISION NOT NULL CHECK (target_energy >= 0.0 AND target_energy <= 1.0),
  energy_tolerance DOUBLE PRECISION NOT NULL DEFAULT 0.15 CHECK (
    energy_tolerance >= 0.05 AND energy_tolerance <= 0.50
  ),
  bpm_min DOUBLE PRECISION NOT NULL DEFAULT 60.0 CHECK (bpm_min >= 30.0 AND bpm_min <= 300.0),
  bpm_max DOUBLE PRECISION NOT NULL DEFAULT 180.0 CHECK (bpm_max >= bpm_min AND bpm_max <= 300.0),
  arc_mode TEXT NOT NULL DEFAULT 'steady' CHECK (arc_mode IN ('steady', 'ramp_up', 'wind_down')),
  cooldown_tracks INTEGER NOT NULL DEFAULT 3 CHECK (cooldown_tracks >= 0 AND cooldown_tracks <= 20),
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_vibe_presets_user_name UNIQUE (user_id, name)
);

CREATE INDEX IF NOT EXISTS idx_vibe_presets_user_id ON public.vibe_presets (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vibe_presets_single_default ON public.vibe_presets (user_id)
  WHERE is_default = true;

DROP TRIGGER IF EXISTS trg_vibe_presets_updated_at ON public.vibe_presets;
CREATE TRIGGER trg_vibe_presets_updated_at
  BEFORE UPDATE ON public.vibe_presets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
