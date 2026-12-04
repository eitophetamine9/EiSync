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

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT CHECK (display_name IS NULL OR LENGTH(display_name) <= 100),
  spotify_connected BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

CREATE TABLE public.tracks_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL CHECK (source IN ('spotify', 'youtube')),
  source_id TEXT NOT NULL CHECK (LENGTH(source_id) BETWEEN 1 AND 128),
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

CREATE INDEX idx_tracks_cache_mood_tags ON public.tracks_cache USING GIN (mood_tags);
CREATE INDEX idx_tracks_cache_expires_at ON public.tracks_cache (source, expires_at);
CREATE INDEX idx_tracks_cache_isrc ON public.tracks_cache (isrc) WHERE isrc IS NOT NULL;
CREATE INDEX idx_tracks_cache_energy_bpm ON public.tracks_cache (energy, bpm);

ALTER TABLE public.tracks_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tracks_cache_read_authenticated" ON public.tracks_cache
  FOR SELECT TO authenticated USING (true);

CREATE TABLE public.user_track_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE INDEX idx_user_track_tags_user_id ON public.user_track_tags (user_id);
CREATE INDEX idx_user_track_tags_track_id ON public.user_track_tags (track_id);
CREATE INDEX idx_user_track_tags_mood_tags ON public.user_track_tags USING GIN (mood_tags);

CREATE TRIGGER trg_user_track_tags_updated_at
  BEFORE UPDATE ON public.user_track_tags
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.user_track_tags ENABLE ROW LEVEL SECURITY;

CREATE POLICY "user_track_tags_select_own" ON public.user_track_tags
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "user_track_tags_insert_own" ON public.user_track_tags
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_track_tags_update_own" ON public.user_track_tags
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "user_track_tags_delete_own" ON public.user_track_tags
  FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE public.vibe_presets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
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

CREATE INDEX idx_vibe_presets_user_id ON public.vibe_presets (user_id);
CREATE UNIQUE INDEX idx_vibe_presets_single_default ON public.vibe_presets (user_id)
  WHERE is_default = true;

CREATE TRIGGER trg_vibe_presets_updated_at
  BEFORE UPDATE ON public.vibe_presets
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.vibe_presets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "vibe_presets_select_own" ON public.vibe_presets
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "vibe_presets_insert_own" ON public.vibe_presets
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "vibe_presets_update_own" ON public.vibe_presets
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "vibe_presets_delete_own" ON public.vibe_presets
  FOR DELETE USING (auth.uid() = user_id);
