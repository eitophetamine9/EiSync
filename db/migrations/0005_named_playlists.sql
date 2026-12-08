ALTER TABLE public.user_saved_playlist
  ADD COLUMN IF NOT EXISTS playlist_name TEXT NOT NULL DEFAULT 'My Playlist'
  CHECK (LENGTH(playlist_name) BETWEEN 1 AND 80);

ALTER TABLE public.user_saved_playlist
  DROP CONSTRAINT IF EXISTS uq_user_saved_playlist_track;

ALTER TABLE public.user_saved_playlist
  ADD CONSTRAINT uq_user_saved_playlist_named_track
  UNIQUE (user_id, playlist_name, track_id);

CREATE INDEX IF NOT EXISTS idx_user_saved_playlist_user_name
  ON public.user_saved_playlist (user_id, playlist_name, added_at DESC);
