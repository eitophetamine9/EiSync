import { describe, expect, it } from 'vitest';
import { applyDjToneProfile, DJ_TONE_PROFILES } from './djToneProfiles';
import type { QueueConfig } from '@/types/queue';

describe('DJ tone profiles', () => {
  it('applies club profile energy, BPM bounds, and arc mode cleanly', () => {
    const base: QueueConfig = {
      moodFilters: ['Focus'],
      targetEnergy: 0.4,
      energyTolerance: 0.16,
      bpmRange: { min: 85, max: 120 },
      arcMode: 'steady',
      cooldownTracks: 2,
    };

    const club = DJ_TONE_PROFILES.find((item) => item.id === 'club')!;
    const updated = applyDjToneProfile(base, club);

    expect(updated.targetEnergy).toBe(0.82);
    expect(updated.bpmRange).toEqual({ min: 118, max: 162 });
    expect(updated.arcMode).toBe('ramp_up');
    expect(updated.cooldownTracks).toBe(2);
  });
});
