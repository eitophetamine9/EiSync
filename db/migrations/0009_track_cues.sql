CREATE TABLE IF NOT EXISTS public.user_track_cues (
  id TEXT PRIMARY KEY CHECK (LENGTH(id) BETWEEN 1 AND 80),
  user_id TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL CHECK (LENGTH(track_id) BETWEEN 1 AND 160),
  position_ms INTEGER NOT NULL CHECK (position_ms >= 0 AND position_ms <= 36000000),
  label TEXT NOT NULL CHECK (LENGTH(label) BETWEEN 1 AND 60),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_track_cues_user_track
  ON public.user_track_cues (user_id, track_id, position_ms ASC);
