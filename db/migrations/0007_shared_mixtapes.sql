CREATE TABLE IF NOT EXISTS public.shared_mixtapes (
  slug TEXT PRIMARY KEY CHECK (slug ~ '^[a-z0-9][a-z0-9-]{4,48}$'),
  title TEXT NOT NULL CHECK (LENGTH(title) BETWEEN 1 AND 80),
  creator_email TEXT,
  tracks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_shared_mixtapes_created_at
  ON public.shared_mixtapes (created_at DESC);
