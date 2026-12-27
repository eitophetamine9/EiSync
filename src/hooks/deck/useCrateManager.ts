import { useMemo } from 'react';
import type { Track } from '@/types/track';

export interface CrateOverview {
  names: string[];
  activeTracks: Track[];
  totalSavedTracks: number;
  savedTrackIds: ReadonlySet<string>;
}

export function useCrateManager(
  savedPlaylists: Record<string, Track[]>,
  activePlaylistName: string,
): CrateOverview {
  return useMemo(() => {
    const names = Object.keys(savedPlaylists);
    const activeTracks = savedPlaylists[activePlaylistName] ?? [];
    const savedTrackIds = new Set<string>();
    let totalSavedTracks = 0;

    for (const tracks of Object.values(savedPlaylists)) {
      totalSavedTracks += tracks.length;
      for (const track of tracks) {
        savedTrackIds.add(track.id);
      }
    }

    return {
      names,
      activeTracks,
      totalSavedTracks,
      savedTrackIds,
    };
  }, [savedPlaylists, activePlaylistName]);
}
