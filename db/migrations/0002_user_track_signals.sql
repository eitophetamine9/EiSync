CREATE TABLE IF NOT EXISTS public.user_track_signals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL CHECK (LENGTH(track_id) BETWEEN 1 AND 160),
  artist TEXT NOT NULL CHECK (LENGTH(artist) BETWEEN 1 AND 300),
  signal_kind TEXT NOT NULL CHECK (signal_kind IN ('liked', 'disliked', 'skipped_early', 'completed', 'replayed')),
  energy DOUBLE PRECISION CHECK (energy IS NULL OR (energy >= 0.0 AND energy <= 1.0)),
  mood_tags TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_track_signals_user_created
  ON public.user_track_signals (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_track_signals_user_kind
  ON public.user_track_signals (user_id, signal_kind);
