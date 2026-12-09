import { describe, expect, it } from 'vitest';
import {
  analyzeQueueTransitions,
  effectiveBpmDelta,
  evaluateTrackTransition,
} from './transitionAnalyzer';
import type { QueuedTrack } from '@/types/queue';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    title: `Track ${overrides.id}`,
    artist: 'Artist',
    durationMs: 200_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: overrides.id,
    isrc: null,
    moodTags: ['Chill'],
    energy: 0.5,
    bpm: 110,
    ...overrides,
  };
}

function toQueued(track: Track): QueuedTrack {
  return {
    track,
    score: 0.85,
    targetEnergyAtSlot: 0.5,
    matchReasons: ['Chill'],
    matchSummary: 'Matched: Chill',
    scoreBreakdown: { mood: 100, energy: 90, bpm: 90, taste: 0 },
  };
}

describe('transitionAnalyzer', () => {
  it('scores tight BPM and energy steps as smooth and recognizes half-time/double-time matches', () => {
    const a = makeTrack({ id: 'a', bpm: 120, energy: 0.52 });
    const b = makeTrack({ id: 'b', bpm: 124, energy: 0.55 });
    const halfTime = makeTrack({ id: 'c', bpm: 60, energy: 0.53 });

    const tight = evaluateTrackTransition(a, b);
    expect(tight.quality).toBe('smooth');
    expect(tight.bpmDelta).toBe(4);
    expect(effectiveBpmDelta(120, 60)).toBe(0);
    expect(evaluateTrackTransition(a, halfTime).quality).toBe('smooth');
  });

  it('flags abrupt BPM and energy jumps as sharp transitions', () => {
    const calm = makeTrack({ id: 'calm', bpm: 78, energy: 0.2 });
    const peak = makeTrack({ id: 'peak', bpm: 168, energy: 0.95 });

    const metric = evaluateTrackTransition(calm, peak);
    expect(metric.quality).toBe('sharp');
    expect(metric.score).toBeLessThan(50);

    const sequence = analyzeQueueTransitions(calm, [toQueued(peak)]);
    expect(sequence).toHaveLength(1);
    expect(sequence[0]?.quality).toBe('sharp');
  });

  it('handles 0-track, 1-track, null BPM/energy, and invalid negative BPM edge cases', () => {
    expect(analyzeQueueTransitions(null, [])).toEqual([]);
    const solo = makeTrack({ id: 'solo', bpm: null, energy: null });
    expect(analyzeQueueTransitions(null, [toQueued(solo)])).toEqual([]);

    const negativeBpm = makeTrack({ id: 'neg', bpm: -120, energy: Number.NaN });
    const zeroBpm = makeTrack({ id: 'zero', bpm: 0, energy: 0.5 });
    expect(effectiveBpmDelta(-120, 120)).toBeNull();
    expect(effectiveBpmDelta(0, 120)).toBeNull();
    expect(effectiveBpmDelta(Number.NaN, 120)).toBeNull();

    const fallback = evaluateTrackTransition(negativeBpm, zeroBpm);
    expect(fallback.bpmDelta).toBeNull();
    expect(fallback.energyDelta).toBeNull();
    expect(fallback.score).toBeGreaterThanOrEqual(0);
    expect(fallback.score).toBeLessThanOrEqual(100);
  });
});
