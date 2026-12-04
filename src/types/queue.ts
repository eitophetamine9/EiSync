import type { MoodTag, Track } from './track';

export type ArcMode = 'steady' | 'ramp_up' | 'wind_down';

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
