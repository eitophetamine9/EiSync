export type TrackSource = 'spotify' | 'youtube';

export const CORE_MOOD_TAGS = [
  'Chill',
  'Late-Night',
  'Focus',
  'Upbeat',
  'Melancholic',
  'Heavy',
  'Ambient',
  'Drive',
] as const;

export type CoreMoodTag = (typeof CORE_MOOD_TAGS)[number];
export type MoodTag = CoreMoodTag | (string & {});

export interface Track {
  id: string;
  title: string;
  artist: string;
  durationMs: number;
  artworkUrl: string | null;
  source: TrackSource;
  sourceId: string;
  youtubeVideoId?: string | null;
  spotifySourceId?: string | null;
  embeddable?: boolean;
  isrc: string | null;
  moodTags: MoodTag[];
  energy: number | null;
  bpm: number | null;
}

export interface TrackCuePoint {
  id: string;
  trackId: string;
  positionMs: number;
  label: string;
  createdAtMs: number;
}

export interface TrackSearchResult {
  tracks: Track[];
  source: TrackSource | 'all';
  cachedCount: number;
}
