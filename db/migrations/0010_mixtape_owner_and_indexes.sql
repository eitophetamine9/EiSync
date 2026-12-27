ALTER TABLE public.shared_mixtapes
  ADD COLUMN IF NOT EXISTS owner_user_id TEXT;

CREATE INDEX IF NOT EXISTS idx_shared_mixtapes_owner_created
  ON public.shared_mixtapes (owner_user_id, created_at DESC)
  WHERE owner_user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_shared_mixtapes_creator_email_created
  ON public.shared_mixtapes (creator_email, created_at DESC)
  WHERE creator_email IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_user_saved_playlist_user_name
  ON public.user_saved_playlist (user_id, playlist_name, added_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_listening_history_user_track
  ON public.user_listening_history (user_id, track_id);
