import type { ArcMode, QueueConfig } from '@/types/queue';
import type { MoodTag } from '@/types/track';

export type DjToneCharacter = 'warm' | 'chill' | 'focus' | 'club';

export interface DjToneProfile {
  id: DjToneCharacter;
  label: string;
  subtitle: string;
  moodFilters: MoodTag[];
  targetEnergy: number;
  bpmMin: number;
  bpmMax: number;
  arcMode: ArcMode;
  crossfadeSeconds: number;
}

export const DJ_TONE_PROFILES: readonly DjToneProfile[] = [
  {
    id: 'warm',
    label: 'Warm Analog',
    subtitle: 'Rich mid-tempo groove, 4s blend',
    moodFilters: ['Late-Night', 'Chill'],
    targetEnergy: 0.46,
    bpmMin: 82,
    bpmMax: 116,
    arcMode: 'steady',
    crossfadeSeconds: 4,
  },
  {
    id: 'chill',
    label: 'Velvet Down',
    subtitle: 'Mellow wind-down curve, 5s fade',
    moodFilters: ['Chill', 'Melancholic'],
    targetEnergy: 0.34,
    bpmMin: 68,
    bpmMax: 105,
    arcMode: 'wind_down',
    crossfadeSeconds: 5,
  },
  {
    id: 'focus',
    label: 'Crisp Focus',
    subtitle: 'Steady pulse, tight vocal/beat fit',
    moodFilters: ['Focus', 'Late-Night'],
    targetEnergy: 0.54,
    bpmMin: 95,
    bpmMax: 126,
    arcMode: 'steady',
    crossfadeSeconds: 2,
  },
  {
    id: 'club',
    label: 'Club Drive',
    subtitle: 'High-energy build, punchy 3s mix',
    moodFilters: ['Upbeat', 'Drive', 'Heavy'],
    targetEnergy: 0.82,
    bpmMin: 118,
    bpmMax: 162,
    arcMode: 'ramp_up',
    crossfadeSeconds: 3,
  },
];

export function applyDjToneProfile(
  prev: QueueConfig,
  profile: DjToneProfile,
): QueueConfig {
  return {
    ...prev,
    moodFilters: profile.moodFilters,
    targetEnergy: profile.targetEnergy,
    bpmRange: { min: profile.bpmMin, max: profile.bpmMax },
    arcMode: profile.arcMode,
  };
}
