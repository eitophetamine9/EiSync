CREATE TABLE IF NOT EXISTS public.search_cache (
  query_hash TEXT PRIMARY KEY CHECK (LENGTH(query_hash) BETWEEN 16 AND 128),
  provider TEXT NOT NULL CHECK (provider IN ('youtube', 'discover')),
  query_text TEXT NOT NULL CHECK (LENGTH(query_text) BETWEEN 1 AND 300),
  tracks_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  cached_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + INTERVAL '7 days')
);

CREATE INDEX IF NOT EXISTS idx_search_cache_expires
  ON public.search_cache (provider, expires_at);
