import { describe, expect, it } from 'vitest';
import { decodeVibeSearchParams, encodeVibeSearchParams } from './vibeShare';
import type { QueueConfig } from '@/types/queue';

describe('vibeShare URL codec', () => {
  it('encodes and decodes queue config and vibe prompt cleanly', () => {
    const config: QueueConfig = {
      moodFilters: ['Late-Night', 'Drive'],
      targetEnergy: 0.62,
      energyTolerance: 0.16,
      bpmRange: { min: 95, max: 128 },
      arcMode: 'ramp_up',
      cooldownTracks: 2,
    };

    const encoded = encodeVibeSearchParams(config, 'midnight synthwave');
    const decoded = decodeVibeSearchParams(encoded);

    expect(decoded).not.toBeNull();
    expect(decoded?.prompt).toBe('midnight synthwave');
    expect(decoded?.configPatch.moodFilters).toEqual(['Late-Night', 'Drive']);
    expect(decoded?.configPatch.targetEnergy).toBe(0.62);
    expect(decoded?.configPatch.bpmRange).toEqual({ min: 95, max: 128 });
    expect(decoded?.configPatch.arcMode).toBe('ramp_up');
  });

  it('clamps out-of-range parameters and ignores invalid moods', () => {
    const decoded = decodeVibeSearchParams(
      'moods=Focus,InvalidTag&energy=9.5&bpmMin=10&bpmMax=999&arc=unknown',
    );

    expect(decoded?.configPatch.moodFilters).toEqual(['Focus']);
    expect(decoded?.configPatch.targetEnergy).toBe(0.95);
    expect(decoded?.configPatch.bpmRange).toEqual({ min: 50, max: 200 });
    expect(decoded?.configPatch.arcMode).toBeUndefined();
  });

  it('encodes and decodes multi-context vibe stacks cleanly', () => {
    const config: QueueConfig = {
      moodFilters: ['Late-Night'],
      targetEnergy: 0.45,
      energyTolerance: 0.16,
      bpmRange: { min: 80, max: 115 },
      arcMode: 'steady',
      cooldownTracks: 2,
    };

    const encoded = encodeVibeSearchParams(config, '', ['90s R&B', 'Rainy Night', 'Slower']);
    const decoded = decodeVibeSearchParams(encoded);

    expect(decoded?.contextStack).toEqual(['90s R&B', 'Rainy Night', 'Slower']);
  });
});
