ALTER TABLE public.user_track_signals
  DROP CONSTRAINT IF EXISTS user_track_signals_signal_kind_check;

ALTER TABLE public.user_track_signals
  ADD CONSTRAINT user_track_signals_signal_kind_check
  CHECK (signal_kind IN ('liked', 'disliked', 'skipped_early', 'completed', 'replayed', 'blocked_artist'));
