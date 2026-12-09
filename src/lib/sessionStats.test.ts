import { describe, expect, it } from 'vitest';
import { computeDayStreak, computeSessionStats } from './sessionStats';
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
      totalListeningMinutes: 0,
      dayStreak: 0,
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
    expect(stats.totalListeningMinutes).toBe(10);
    expect(stats.dayStreak).toBe(1);
  });

  it('computes multi-day listening streaks and ignores invalid timestamps or zero durations', () => {
    const dayMs = 86_400_000;
    const now = 20_000 * dayMs + 3600_000;
    expect(computeDayStreak([Number.NaN, -100, 0], now)).toBe(0);
    expect(computeDayStreak([now, now - 1000, now - dayMs, now - 2 * dayMs], now)).toBe(3);
    expect(computeDayStreak([now - dayMs, now - 2 * dayMs, now - 5 * dayMs], now)).toBe(2);

    const zeroDur = makeTrack({ id: 'z', durationMs: 0 });
    const stats = computeSessionStats([zeroDur], null, [], [now, now - dayMs], now);
    expect(stats.totalListeningMinutes).toBe(0);
    expect(stats.dayStreak).toBe(2);
  });
});
