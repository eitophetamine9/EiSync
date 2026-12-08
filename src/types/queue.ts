import type { MoodTag, Track } from './track';

export type ArcMode = 'steady' | 'ramp_up' | 'wind_down';

export type BehaviorSignalKind =
  | 'skipped_early'
  | 'completed'
  | 'replayed'
  | 'liked'
  | 'disliked';

export interface BehaviorSignal {
  trackId: string;
  artist: string;
  moodTags: MoodTag[];
  energy: number | null;
  kind: BehaviorSignalKind;
  timestampMs: number;
}

export interface IntentSessionContext {
  moods?: MoodTag[];
  targetEnergy?: number;
  bpmFloor?: number;
  bpmCeiling?: number;
  arcMode?: ArcMode;
  currentTrackTitle?: string;
  currentTrackArtist?: string;
}

export interface RecommendedTrackSeed {
  title: string;
  artist: string;
  estimatedEnergy?: number;
  estimatedBpm?: number;
}

export interface IntentConfigResult {
  moods: MoodTag[];
  targetEnergy: number;
  energyBand: number;
  bpmFloor: number;
  bpmCeiling: number;
  sessionArc: ArcMode;
  reasoning: string;
  searchQueries: string[];
  recommendedTracks?: RecommendedTrackSeed[];
  excludeTerms?: string[];
  contextStack?: string[];
  provider: 'gemini' | 'heuristic';
}

export interface QueueConfig {
  moodFilters: MoodTag[];
  targetEnergy: number;
  energyTolerance: number;
  bpmRange: {
    min: number;
    max: number;
  };
  arcMode: ArcMode;
  cooldownTracks: number;
  maxQueueLength?: number;
}

export interface QueuedTrack {
  track: Track;
  score: number;
  targetEnergyAtSlot: number;
  matchReasons: string[];
  matchSummary: string;
}

export interface VibePreset {
  id: string;
  name: string;
  moodFilters: MoodTag[];
  targetEnergy: number;
  energyTolerance: number;
  bpmMin: number;
  bpmMax: number;
  arcMode: ArcMode;
  cooldownTracks: number;
  isDefault: boolean;
}
