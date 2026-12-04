import type { Track, TrackSearchResult, TrackSource } from '@/types/track';

export interface ProviderSearchOptions {
  query: string;
  limit?: number;
}

/**
 * Port contract implemented by Spotify and YouTube provider adapters.
 */
export interface MediaProvider {
  readonly source: TrackSource;
  searchTracks(options: ProviderSearchOptions): Promise<TrackSearchResult>;
  getTrackBySourceId(sourceId: string): Promise<Track | null>;
}

export function buildCanonicalTrackId(source: TrackSource, sourceId: string): string {
  return `${source}:${sourceId}`;
}

export function parseIsoDurationToMs(isoDuration: string): number {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(isoDuration.trim());
  if (!match) {
    return 0;
  }
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return (hours * 3600 + minutes * 60 + seconds) * 1000;
}
