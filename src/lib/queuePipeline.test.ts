import { describe, expect, it } from 'vitest';
import { applyDjToneProfile, DJ_TONE_PROFILES } from './djToneProfiles';
import { buildDynamicQueue } from './queueEngine';
import { computeSessionStats } from './sessionStats';
import { estimateBpmFromTimestamps } from './tapBpmEstimator';
import type { BehaviorSignal, QueueConfig } from '@/types/queue';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    title: `Track ${overrides.id}`,
    artist: `Artist ${overrides.id}`,
    durationMs: 210_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: overrides.id,
    isrc: null,
    moodTags: ['Chill'],
    energy: 0.45,
    bpm: 100,
    ...overrides,
  };
}

describe('v1.3 end-to-end queue, tone, tap BPM, blocklist, and stats pipeline', () => {
  it('combines DJ tone profile, tapped BPM bounds, artist blocklist, title dedupe, and stats', () => {
    const baseConfig: QueueConfig = {
      moodFilters: ['Late-Night'],
      targetEnergy: 0.5,
      energyTolerance: 0.15,
      bpmRange: { min: 90, max: 130 },
      arcMode: 'steady',
      cooldownTracks: 2,
    };

    const crispFocus = DJ_TONE_PROFILES.find((item) => item.id === 'crisp_focus')!;
    const tonedConfig = applyDjToneProfile(baseConfig, crispFocus);

    const tapEstimate = estimateBpmFromTimestamps([0, 500, 1000, 1500]);
    expect(tapEstimate?.bpm).toBe(120);

    const activeConfig: QueueConfig = {
      ...tonedConfig,
      bpmRange: {
        min: tapEstimate?.bpmMin ?? tonedConfig.bpmRange.min,
        max: tapEstimate?.bpmMax ?? tonedConfig.bpmRange.max,
      },
    };

    const candidates: Track[] = [
      makeTrack({
        id: 'yt:1',
        title: 'Daydreaming',
        artist: 'Tycho',
        moodTags: ['Focus', 'Chill'],
        energy: 0.5,
        bpm: 118,
      }),
      makeTrack({
        id: 'yt:2',
        title: 'Daydreaming (Remastered 2022)',
        artist: 'Tycho',
        moodTags: ['Focus', 'Chill'],
        energy: 0.5,
        bpm: 118,
      }),
      makeTrack({
        id: 'yt:3',
        title: 'Loud Anthem',
        artist: 'Blocked DJ',
        moodTags: ['Focus'],
        energy: 0.52,
        bpm: 120,
      }),
      makeTrack({
        id: 'yt:4',
        title: 'Pulse',
        artist: 'Bonobo',
        moodTags: ['Focus'],
        energy: 0.55,
        bpm: 122,
      }),
    ];

    const signals: BehaviorSignal[] = [
      {
        trackId: 'artist:blocked dj',
        artist: 'Blocked DJ',
        moodTags: [],
        energy: null,
        kind: 'blocked_artist',
        timestampMs: 1000,
      },
      {
        trackId: 'yt:1',
        artist: 'Tycho',
        moodTags: ['Focus'],
        energy: 0.5,
        kind: 'liked',
        timestampMs: 2000,
      },
    ];

    const queue = buildDynamicQueue({
      candidates,
      config: activeConfig,
      behaviorSignals: signals,
    });

    expect(queue.map((item) => item.track.id)).toEqual(['yt:1', 'yt:4']);
    expect(queue[0]?.scoreBreakdown.bpm).toBe(100);
    expect(queue[0]?.scoreBreakdown.taste).toBeGreaterThan(0);

    const stats = computeSessionStats(
      queue.map((item) => item.track),
      null,
      signals,
    );
    expect(stats.tracksPlayed).toBe(2);
    expect(stats.likesCount).toBe(1);
    expect(stats.avgBpm).toBe(120);
  });
});
