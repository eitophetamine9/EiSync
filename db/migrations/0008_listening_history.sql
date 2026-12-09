CREATE TABLE IF NOT EXISTS public.user_listening_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL REFERENCES public."user"(id) ON DELETE CASCADE,
  track_id TEXT NOT NULL CHECK (LENGTH(track_id) BETWEEN 1 AND 160),
  track_json JSONB NOT NULL,
  played_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_listening_history_user_played
  ON public.user_listening_history (user_id, played_at DESC);
