import type { MoodTag, Track } from './track';

export type ArcMode = 'steady' | 'ramp_up' | 'wind_down';

export type BehaviorSignalKind =
  | 'skipped_early'
  | 'completed'
  | 'replayed'
  | 'liked'
  | 'disliked'
  | 'blocked_artist';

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

export interface ListeningGuardrails {
  maxDurationMin: number | null;
  excludeLive: boolean;
  excludeRemix: boolean;
  djFlowLock: boolean;
}

export const DEFAULT_LISTENING_GUARDRAILS: ListeningGuardrails = {
  maxDurationMin: null,
  excludeLive: false,
  excludeRemix: false,
  djFlowLock: false,
};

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
  guardrails?: ListeningGuardrails;
}

export interface ScoreBreakdown {
  mood: number;
  energy: number;
  bpm: number;
  taste: number;
}

export interface PinnedQueueSlot {
  trackId: string;
  index: number;
}

export interface QueuedTrack {
  track: Track;
  score: number;
  targetEnergyAtSlot: number;
  matchReasons: string[];
  matchSummary: string;
  scoreBreakdown: ScoreBreakdown;
  pinned?: boolean;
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
