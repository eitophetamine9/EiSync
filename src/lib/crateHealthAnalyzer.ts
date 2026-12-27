import { normalizeCanonicalTitle } from '@/lib/queueEngine';
import type { Track } from '@/types/track';

const YOUTUBE_ID_REGEX = /^[A-Za-z0-9_-]{11}$/;

export interface CrateHealthReport {
  totalTracks: number;
  duplicateIds: string[];
  brokenTrackIds: string[];
  missingTelemetryCount: number;
  isHealthy: boolean;
}

function buildCanonicalKey(track: Track): string {
  const artist = track.artist.trim().toLowerCase();
  const title = normalizeCanonicalTitle(track.title);
  return title ? `${artist}::${title}` : track.id.trim().toLowerCase();
}

export function hasValidPlayableId(track: Track): boolean {
  if (track.youtubeVideoId && YOUTUBE_ID_REGEX.test(track.youtubeVideoId.trim())) {
    return true;
  }
  if (track.source === 'youtube') {
    return YOUTUBE_ID_REGEX.test(track.sourceId.trim());
  }
  return track.sourceId.trim().length > 0;
}

export function analyzeCrateHealth(
  tracks: Track[],
  unembeddableIds?: ReadonlySet<string>,
): CrateHealthReport {
  const seenKeys = new Set<string>();
  const duplicateIds: string[] = [];
  const brokenTrackIds: string[] = [];
  let missingTelemetryCount = 0;

  for (const track of tracks) {
    const key = buildCanonicalKey(track);
    if (seenKeys.has(key)) {
      duplicateIds.push(track.id);
    } else {
      seenKeys.add(key);
    }

    const ytId = track.youtubeVideoId ?? (track.source === 'youtube' ? track.sourceId : null);
    const blocked = Boolean(ytId && unembeddableIds?.has(ytId));
    if (blocked || !hasValidPlayableId(track) || track.embeddable === false) {
      brokenTrackIds.push(track.id);
    }

    if (track.bpm === null || track.energy === null) {
      missingTelemetryCount += 1;
    }
  }

  return {
    totalTracks: tracks.length,
    duplicateIds,
    brokenTrackIds,
    missingTelemetryCount,
    isHealthy: duplicateIds.length === 0 && brokenTrackIds.length === 0,
  };
}

export function deduplicateCrateTracks(tracks: Track[]): {
  cleaned: Track[];
  removedTracks: Track[];
} {
  const seenKeys = new Set<string>();
  const cleaned: Track[] = [];
  const removedTracks: Track[] = [];

  for (const track of tracks) {
    const key = buildCanonicalKey(track);
    if (seenKeys.has(key)) {
      removedTracks.push(track);
      continue;
    }
    seenKeys.add(key);
    cleaned.push(track);
  }

  return { cleaned, removedTracks };
}
