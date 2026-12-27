'use client';

import type { Track } from '@/types/track';

interface DeckLiveAnnouncerProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  latestToastMessage: string | null;
}

export function DeckLiveAnnouncer({
  currentTrack,
  isPlaying,
  latestToastMessage,
}: DeckLiveAnnouncerProps) {
  const trackAnnouncement = currentTrack
    ? `${isPlaying ? 'Now playing' : 'Paused'}: ${currentTrack.title} by ${currentTrack.artist}`
    : '';

  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      {latestToastMessage || trackAnnouncement}
    </div>
  );
}
