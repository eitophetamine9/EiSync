import { describe, expect, it } from 'vitest';
import { buildDynamicQueue, computeTargetEnergyForSlot } from './queueEngine';
import type { Track } from '@/types/track';
import type { BehaviorSignal, QueueConfig } from '@/types/queue';

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    title: `Track ${overrides.id}`,
    artist: `Artist ${overrides.id}`,
    durationMs: 210_000,
    artworkUrl: null,
    source: 'spotify',
    sourceId: overrides.id,
    isrc: null,
    moodTags: ['Chill'],
    energy: 0.5,
    bpm: 110,
    ...overrides,
  };
}

const baseConfig: QueueConfig = {
  moodFilters: ['Late-Night'],
  targetEnergy: 0.5,
  energyTolerance: 0.15,
  bpmRange: { min: 90, max: 130 },
  arcMode: 'steady',
  cooldownTracks: 2,
};

describe('computeTargetEnergyForSlot', () => {
  it('locks energy for steady mode', () => {
    expect(computeTargetEnergyForSlot(0, 5, 0.6, 'steady')).toBe(0.6);
    expect(computeTargetEnergyForSlot(4, 5, 0.6, 'steady')).toBe(0.6);
  });

  it('increases target energy across slots in ramp_up mode', () => {
    const first = computeTargetEnergyForSlot(0, 5, 0.5, 'ramp_up');
    const last = computeTargetEnergyForSlot(4, 5, 0.5, 'ramp_up');
    expect(first).toBeLessThan(0.5);
    expect(last).toBeGreaterThan(0.5);
    expect(last).toBeGreaterThan(first);
  });

  it('decreases target energy across slots in wind_down mode', () => {
    const first = computeTargetEnergyForSlot(0, 5, 0.5, 'wind_down');
    const last = computeTargetEnergyForSlot(4, 5, 0.5, 'wind_down');
    expect(first).toBeGreaterThan(0.5);
    expect(last).toBeLessThan(0.5);
    expect(first).toBeGreaterThan(last);
  });
});

describe('buildDynamicQueue', () => {
  it('ranks mood, energy, and BPM matches higher and includes explainable reasons', () => {
    const candidates: Track[] = [
      makeTrack({
        id: 'spotify:bad',
        artist: 'Artist A',
        moodTags: ['Upbeat'],
        energy: 0.95,
        bpm: 165,
      }),
      makeTrack({
        id: 'youtube:ideal',
        source: 'youtube',
        artist: 'Artist B',
        moodTags: ['Late-Night', 'Focus'],
        energy: 0.52,
        bpm: 112,
      }),
    ];

    const queue = buildDynamicQueue({ candidates, config: baseConfig });
    expect(queue).toHaveLength(2);
    expect(queue[0]?.track.id).toBe('youtube:ideal');
    expect(queue[0]?.matchSummary).toContain('Late-Night');
    expect(queue[0]?.score).toBeGreaterThan(queue[1]?.score ?? 0);
  });

  it('enforces artist cooldown across N recent tracks', () => {
    const candidates: Track[] = [
      makeTrack({ id: 'spotify:1', artist: 'Burial', moodTags: ['Late-Night'], energy: 0.5 }),
      makeTrack({ id: 'spotify:2', artist: 'Burial', moodTags: ['Late-Night'], energy: 0.5 }),
      makeTrack({ id: 'youtube:3', source: 'youtube', artist: 'Four Tet', moodTags: ['Late-Night'], energy: 0.48 }),
      makeTrack({ id: 'spotify:4', artist: 'Floating Points', moodTags: ['Late-Night'], energy: 0.51 }),
    ];

    const queue = buildDynamicQueue({
      candidates,
      config: { ...baseConfig, cooldownTracks: 2 },
    });

    const artists = queue.map((item) => item.track.artist);
    expect(artists[0]).toBe('Burial');
    expect(artists[1]).not.toBe('Burial');
    expect(artists[2]).not.toBe('Burial');
  });

  it('orders tracks along a ramp_up energy curve', () => {
    const candidates: Track[] = [
      makeTrack({ id: '1', artist: 'A', moodTags: ['Late-Night'], energy: 0.72, bpm: 120 }),
      makeTrack({ id: '2', artist: 'B', moodTags: ['Late-Night'], energy: 0.3, bpm: 100 }),
      makeTrack({ id: '3', artist: 'C', moodTags: ['Late-Night'], energy: 0.5, bpm: 110 }),
    ];

    const queue = buildDynamicQueue({
      candidates,
      config: { ...baseConfig, arcMode: 'ramp_up', cooldownTracks: 0 },
    });

    expect(queue.map((item) => item.track.energy)).toEqual([0.3, 0.5, 0.72]);
  });

  it('excludes currentTrack from the generated upcoming queue', () => {
    const current = makeTrack({ id: 'spotify:now', artist: 'Current' });
    const other = makeTrack({ id: 'youtube:next', source: 'youtube', artist: 'Next' });

    const queue = buildDynamicQueue({
      candidates: [current, other],
      currentTrack: current,
      config: baseConfig,
    });

    expect(queue).toHaveLength(1);
    expect(queue[0]?.track.id).toBe('youtube:next');
  });

  it('penalizes early-skipped artists and nudges energy away from skipped high-energy tracks', () => {
    const loud = makeTrack({
      id: 'spotify:loud',
      artist: 'Skipped Artist',
      moodTags: ['Late-Night'],
      energy: 0.85,
      bpm: 125,
    });
    const calm = makeTrack({
      id: 'youtube:calm',
      source: 'youtube',
      artist: 'Steady Artist',
      moodTags: ['Late-Night'],
      energy: 0.4,
      bpm: 108,
    });

    const signals: BehaviorSignal[] = [
      {
        trackId: 'spotify:prev-loud',
        artist: 'Skipped Artist',
        moodTags: ['Heavy'],
        energy: 0.88,
        kind: 'skipped_early',
        timestampMs: Date.now(),
      },
    ];

    const queue = buildDynamicQueue({
      candidates: [loud, calm],
      config: { ...baseConfig, targetEnergy: 0.6 },
      behaviorSignals: signals,
    });

    expect(queue[0]?.track.id).toBe('youtube:calm');
  });

  it('excludes unembeddable tracks and excludedVideoIds from generated queues', () => {
    const blocked = makeTrack({
      id: 'youtube:blocked',
      source: 'youtube',
      sourceId: 'blocked',
      artist: 'Blocked Artist',
      moodTags: ['Late-Night'],
    });
    const flaggedFalse = makeTrack({
      id: 'youtube:noembed',
      source: 'youtube',
      sourceId: 'noembed',
      embeddable: false,
      artist: 'NoEmbed Artist',
      moodTags: ['Late-Night'],
    });
    const valid = makeTrack({
      id: 'youtube:valid',
      source: 'youtube',
      sourceId: 'valid',
      artist: 'Valid Artist',
      moodTags: ['Late-Night'],
    });

    const queue = buildDynamicQueue({
      candidates: [blocked, flaggedFalse, valid],
      config: baseConfig,
      excludedVideoIds: new Set(['blocked']),
    });

    expect(queue.map((item) => item.track.id)).toEqual(['youtube:valid']);
  });

  it('boosts liked tracks and deprioritizes disliked tracks', () => {
    const likedTrack = makeTrack({
      id: 'youtube:liked1',
      artist: 'Artist Alpha',
      moodTags: ['Late-Night'],
    });
    const dislikedTrack = makeTrack({
      id: 'youtube:disliked1',
      artist: 'Artist Beta',
      moodTags: ['Late-Night'],
    });
    const neutralTrack = makeTrack({
      id: 'youtube:neutral1',
      artist: 'Artist Gamma',
      moodTags: ['Late-Night'],
    });

    const signals: BehaviorSignal[] = [
      {
        trackId: likedTrack.id,
        artist: likedTrack.artist,
        moodTags: likedTrack.moodTags,
        energy: 0.5,
        kind: 'liked',
        timestampMs: Date.now() - 1000,
      },
      {
        trackId: dislikedTrack.id,
        artist: dislikedTrack.artist,
        moodTags: dislikedTrack.moodTags,
        energy: 0.5,
        kind: 'disliked',
        timestampMs: Date.now() - 500,
      },
    ];

    const queue = buildDynamicQueue({
      candidates: [dislikedTrack, neutralTrack, likedTrack],
      config: baseConfig,
      behaviorSignals: signals,
    });

    expect(queue[0]?.track.id).toBe('youtube:liked1');
    expect(queue[queue.length - 1]?.track.id).toBe('youtube:disliked1');
  });
});
