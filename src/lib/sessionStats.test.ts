import { describe, expect, it } from 'vitest';
import { computeSessionStats } from './sessionStats';
import type { BehaviorSignal } from '@/types/queue';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    title: `Track ${overrides.id}`,
    artist: 'Tycho',
    durationMs: 200_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: overrides.id,
    isrc: null,
    moodTags: ['Chill'],
    energy: 0.5,
    bpm: 100,
    ...overrides,
  };
}

describe('computeSessionStats', () => {
  it('returns empty averages when no tracks have been played', () => {
    const result = computeSessionStats([], null, []);
    expect(result).toEqual({
      tracksPlayed: 0,
      likesCount: 0,
      skipsCount: 0,
      avgEnergy: null,
      avgBpm: null,
      topMoods: [],
      topArtists: [],
    });
  });

  it('aggregates moods, artists, energy, BPM, likes, and early skips', () => {
    const history = [
      makeTrack({ id: '1', artist: 'Tycho', moodTags: ['Chill', 'Focus'], energy: 0.4, bpm: 100 }),
      makeTrack({ id: '2', artist: 'Tycho', moodTags: ['Chill'], energy: 0.6, bpm: 120 }),
    ];
    const current = makeTrack({
      id: '3',
      artist: 'Bonobo',
      moodTags: ['Late-Night', 'Chill'],
      energy: 0.8,
      bpm: 110,
    });
    const signals: BehaviorSignal[] = [
      {
        trackId: '1',
        artist: 'Tycho',
        moodTags: ['Chill'],
        energy: 0.4,
        kind: 'liked',
        timestampMs: 1,
      },
      {
        trackId: '2',
        artist: 'Tycho',
        moodTags: ['Chill'],
        energy: 0.6,
        kind: 'skipped_early',
        timestampMs: 2,
      },
    ];

    const stats = computeSessionStats(history, current, signals);
    expect(stats.tracksPlayed).toBe(3);
    expect(stats.likesCount).toBe(1);
    expect(stats.skipsCount).toBe(1);
    expect(stats.avgEnergy).toBe(0.6);
    expect(stats.avgBpm).toBe(110);
    expect(stats.topMoods[0]).toEqual({ label: 'Chill', count: 3 });
    expect(stats.topArtists[0]).toEqual({ label: 'Tycho', count: 2 });
  });
});
