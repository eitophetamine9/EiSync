CREATE TABLE IF NOT EXISTS public.user_saved_playlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL CHECK (LENGTH(track_id) BETWEEN 1 AND 160),
  track_json JSONB NOT NULL,
  added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_user_saved_playlist_track UNIQUE (user_id, track_id)
);

CREATE INDEX IF NOT EXISTS idx_user_saved_playlist_user_added
  ON public.user_saved_playlist (user_id, added_at DESC);
