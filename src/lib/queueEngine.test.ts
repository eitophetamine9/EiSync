import { describe, expect, it } from 'vitest';
import {
  buildDynamicQueue,
  bulkRemoveQueueSlots,
  computeTargetEnergyForSlot,
  normalizeCanonicalTitle,
  reorderQueueSlot,
} from './queueEngine';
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

  it('populates per-factor scoreBreakdown values on each queued item', () => {
    const ideal = makeTrack({
      id: 'youtube:breakdown',
      artist: 'Tycho',
      moodTags: ['Late-Night'],
      energy: 0.5,
      bpm: 112,
    });

    const queue = buildDynamicQueue({
      candidates: [ideal],
      config: baseConfig,
    });

    expect(queue[0]?.scoreBreakdown).toEqual({
      mood: 100,
      energy: 100,
      bpm: 100,
      taste: 0,
    });
  });

  it('filters artists blocked via blocked_artist signals or blockedArtists set', () => {
    const blockedTrack = makeTrack({
      id: 'youtube:b1',
      artist: 'Blocked Band',
      moodTags: ['Late-Night'],
    });
    const allowedTrack = makeTrack({
      id: 'youtube:a1',
      artist: 'Allowed Band',
      moodTags: ['Late-Night'],
    });

    const queue = buildDynamicQueue({
      candidates: [blockedTrack, allowedTrack],
      config: baseConfig,
      behaviorSignals: [
        {
          trackId: 'artist:blocked-band',
          artist: 'blocked band',
          moodTags: [],
          energy: null,
          kind: 'blocked_artist',
          timestampMs: Date.now(),
        },
      ],
    });

    expect(queue.map((item) => item.track.id)).toEqual(['youtube:a1']);
  });

  it('deduplicates remastered and live editions of the same song', () => {
    expect(normalizeCanonicalTitle('Midnight City (2011 Remastered)')).toBe('midnight city');
    expect(normalizeCanonicalTitle('Midnight City - Live at Red Rocks')).toBe('midnight city');

    const studio = makeTrack({
      id: 'youtube:orig',
      title: 'Midnight City',
      artist: 'M83',
      moodTags: ['Late-Night'],
    });
    const remaster = makeTrack({
      id: 'youtube:remaster',
      title: 'Midnight City (Remastered 2021)',
      artist: 'M83',
      moodTags: ['Late-Night'],
    });
    const live = makeTrack({
      id: 'youtube:live',
      title: 'Midnight City [Live]',
      artist: 'M83',
      moodTags: ['Late-Night'],
    });

    const queue = buildDynamicQueue({
      candidates: [studio, remaster, live],
      config: baseConfig,
    });

    expect(queue).toHaveLength(1);
    expect(queue[0]?.track.id).toBe('youtube:orig');
  });

  it('preserves pinned slots across scoring updates and handles edge-case pins cleanly', () => {
    const lowMatch = makeTrack({
      id: 'yt:low',
      artist: 'Low Match',
      moodTags: ['Upbeat'],
      energy: 0.95,
      bpm: 170,
    });
    const highMatch = makeTrack({
      id: 'yt:high',
      artist: 'High Match',
      moodTags: ['Late-Night'],
      energy: 0.5,
      bpm: 110,
    });
    const midMatch = makeTrack({
      id: 'yt:mid',
      artist: 'Mid Match',
      moodTags: ['Late-Night'],
      energy: 0.55,
      bpm: 115,
    });
    const blocked = makeTrack({
      id: 'yt:blocked',
      artist: 'Blocked Artist',
      moodTags: ['Late-Night'],
    });

    const queue = buildDynamicQueue({
      candidates: [lowMatch, highMatch, midMatch, blocked],
      config: baseConfig,
      blockedArtists: new Set(['blocked artist']),
      pinnedSlots: [
        { trackId: 'yt:low', index: 0 },
        { trackId: 'yt:mid', index: 99 },
        { trackId: 'yt:blocked', index: 1 },
        { trackId: 'yt:missing', index: -5 },
      ],
    });

    expect(queue.map((item) => item.track.id)).toEqual(['yt:low', 'yt:high', 'yt:mid']);
    expect(queue[0]?.pinned).toBe(true);
    expect(queue[1]?.pinned).toBeUndefined();
    expect(queue[2]?.pinned).toBe(true);
  });

  it('handles empty candidate pools gracefully even when stale pins are provided', () => {
    const queue = buildDynamicQueue({
      candidates: [],
      config: baseConfig,
      pinnedSlots: [{ trackId: 'yt:ghost', index: 0 }],
    });
    expect(queue).toEqual([]);
  });

  it('enforces DJ Flow Lock tempo continuity and guardrail filtering including empty fallback', () => {
    const current = makeTrack({
      id: 'yt:now',
      artist: 'Now Artist',
      moodTags: ['Late-Night'],
      bpm: 110,
      energy: 0.5,
    });
    const smoothNext = makeTrack({
      id: 'yt:smooth',
      artist: 'Smooth Artist',
      moodTags: ['Late-Night'],
      bpm: 114,
      energy: 0.5,
    });
    const jumpNext = makeTrack({
      id: 'yt:jump',
      artist: 'Jump Artist',
      moodTags: ['Late-Night'],
      bpm: 148,
      energy: 0.5,
    });
    const liveTrack = makeTrack({
      id: 'yt:live',
      title: 'Concert Track (Live)',
      artist: 'Live Artist',
      moodTags: ['Late-Night'],
      bpm: 110,
    });
    const nullBpmTrack = makeTrack({
      id: 'yt:nullbpm',
      artist: 'Mystery BPM',
      moodTags: ['Late-Night'],
      bpm: null,
    });

    const queue = buildDynamicQueue({
      candidates: [jumpNext, liveTrack, nullBpmTrack, smoothNext],
      currentTrack: current,
      config: {
        ...baseConfig,
        bpmRange: { min: 90, max: 160 },
        guardrails: {
          maxDurationMin: 10,
          excludeLive: true,
          excludeRemix: false,
          djFlowLock: true,
        },
      },
    });

    expect(queue.map((i) => i.track.id)).not.toContain('yt:live');
    expect(queue[0]?.track.id).toBe('yt:smooth');

    const allFiltered = buildDynamicQueue({
      candidates: [liveTrack],
      config: {
        ...baseConfig,
        guardrails: {
          maxDurationMin: null,
          excludeLive: true,
          excludeRemix: false,
          djFlowLock: false,
        },
      },
    });
    expect(allFiltered).toEqual([]);
  });

  it('reorders queue slots cleanly and ignores out-of-bounds indices', () => {
    const t1 = makeTrack({ id: 'yt:1', title: 'One', energy: 0.5, bpm: 100, moodTags: ['Chill'] });
    const t2 = makeTrack({ id: 'yt:2', title: 'Two', energy: 0.5, bpm: 105, moodTags: ['Chill'] });
    const t3 = makeTrack({ id: 'yt:3', title: 'Three', energy: 0.5, bpm: 110, moodTags: ['Chill'] });
    const queue = buildDynamicQueue({ candidates: [t1, t2, t3], config: baseConfig });
    const ids = queue.map((q) => q.track.id);

    const moved = reorderQueueSlot(queue, 2, 0);
    expect(moved.map((q) => q.track.id)).toEqual([ids[2], ids[0], ids[1]]);
    expect(reorderQueueSlot(queue, -1, 1)).toBe(queue);
    expect(reorderQueueSlot(queue, 0, 99)).toBe(queue);
  });

  it('bulk removes queue slots safely while ignoring invalid or duplicate indices', () => {
    const t1 = makeTrack({ id: 'yt:1', title: 'One', energy: 0.5, bpm: 100, moodTags: ['Chill'] });
    const t2 = makeTrack({ id: 'yt:2', title: 'Two', energy: 0.5, bpm: 105, moodTags: ['Chill'] });
    const t3 = makeTrack({ id: 'yt:3', title: 'Three', energy: 0.5, bpm: 110, moodTags: ['Chill'] });
    const queue = buildDynamicQueue({ candidates: [t1, t2, t3], config: baseConfig });
    const ids = queue.map((q) => q.track.id);

    const { nextQueue, removed } = bulkRemoveQueueSlots(queue, [0, 2, 2, -1, 99]);
    expect(removed.map((q) => q.track.id)).toEqual([ids[0], ids[2]]);
    expect(nextQueue.map((q) => q.track.id)).toEqual([ids[1]]);
  });
});
