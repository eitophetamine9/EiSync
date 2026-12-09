'use client';

import { useEffect } from 'react';
import type { Track } from '@/types/track';

export interface MediaSessionBinding {
  currentTrack: Track | null;
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
  playbackRate?: number;
  onPlay: () => void;
  onPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeekTo?: (positionMs: number) => void;
}

export function syncNavigatorMediaSession(binding: MediaSessionBinding): boolean {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
    return false;
  }

  const session = navigator.mediaSession;
  if (!session) {
    return false;
  }

  const { currentTrack, isPlaying, progressMs, durationMs, playbackRate = 1 } = binding;

  try {
    if (currentTrack && typeof MediaMetadata !== 'undefined') {
      const artworkSrc = currentTrack.artworkUrl ?? '/icon.svg';
      session.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.source === 'spotify' ? 'Spotify · EiSync' : 'YouTube · EiSync',
        artwork: [
          {
            src: artworkSrc,
            sizes: currentTrack.artworkUrl ? '512x512' : 'any',
            type: currentTrack.artworkUrl ? 'image/jpeg' : 'image/svg+xml',
          },
        ],
      });
    } else if (!currentTrack) {
      session.metadata = null;
    }

    session.playbackState = isPlaying ? 'playing' : currentTrack ? 'paused' : 'none';

    if (typeof session.setPositionState === 'function' && durationMs > 0) {
      const safeDurationSec = Math.max(0.1, durationMs / 1000);
      const safePositionSec = Math.min(safeDurationSec, Math.max(0, progressMs / 1000));
      session.setPositionState({
        duration: safeDurationSec,
        playbackRate: Number.isFinite(playbackRate) && playbackRate > 0 ? playbackRate : 1,
        position: safePositionSec,
      });
    }
  } catch {
    return false;
  }

  return true;
}

export function registerMediaSessionActions(
  binding: Pick<MediaSessionBinding, 'onPlay' | 'onPause' | 'onNext' | 'onPrevious' | 'onSeekTo'>,
): () => void {
  if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !navigator.mediaSession) {
    return () => undefined;
  }

  const session = navigator.mediaSession;
  const setSafe = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
    try {
      session.setActionHandler(action, handler);
    } catch {
      void 0;
    }
  };

  setSafe('play', () => binding.onPlay());
  setSafe('pause', () => binding.onPause());
  setSafe('nexttrack', () => binding.onNext());
  setSafe('previoustrack', () => binding.onPrevious());
  if (binding.onSeekTo) {
    setSafe('seekto', (details) => {
      if (typeof details.seekTime === 'number' && Number.isFinite(details.seekTime)) {
        binding.onSeekTo?.(Math.max(0, Math.round(details.seekTime * 1000)));
      }
    });
  }

  return () => {
    setSafe('play', null);
    setSafe('pause', null);
    setSafe('nexttrack', null);
    setSafe('previoustrack', null);
    setSafe('seekto', null);
  };
}

export function useMediaSession(binding: MediaSessionBinding): void {
  const { onPlay, onPause, onNext, onPrevious, onSeekTo } = binding;

  useEffect(() => {
    return registerMediaSessionActions({ onPlay, onPause, onNext, onPrevious, onSeekTo });
  }, [onNext, onPause, onPlay, onPrevious, onSeekTo]);

  useEffect(() => {
    syncNavigatorMediaSession(binding);
  }, [binding]);
}
