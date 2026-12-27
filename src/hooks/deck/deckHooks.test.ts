import { describe, expect, it } from 'vitest';
import {
  countLocalGuestTracks,
  DEFAULT_PLAYBACK_PREFS,
  parsePlaybackPrefs,
} from './useDeckPersistence';
import {
  computeQueueDiffIds,
  reconcilePinnedSlotsAfterBulkRemove,
  reconcilePinnedSlotsAfterReorder,
} from './useQueueActions';
import {
  clampAbLoopBounds,
  classifyYouTubeErrorCode,
  getCrossfadeSeconds,
  inferCrossfadeProfile,
  isRecoverableYouTubeError,
} from '@/lib/player/playbackErrors';
import type { QueuedTrack } from '@/types/queue';
import type { Track } from '@/types/track';

function makeTrack(id: string): Track {
  return {
    id,
    title: `Track ${id}`,
    artist: 'Artist',
    durationMs: 180_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: id,
    isrc: null,
    moodTags: ['Chill'],
    energy: 0.5,
    bpm: 120,
  };
}

function makeQueued(id: string): QueuedTrack {
  return {
    track: makeTrack(id),
    score: 0.8,
    targetEnergyAtSlot: 0.5,
    matchReasons: ['Mood'],
    matchSummary: 'Matched: Mood',
    scoreBreakdown: {
      mood: 80,
      energy: 80,
      bpm: 80,
      taste: 0,
    },
  };
}

describe('deck hooks and playback error helpers', () => {
  it('parses valid playback prefs and falls back safely on corrupt input', () => {
    expect(parsePlaybackPrefs(null)).toEqual(DEFAULT_PLAYBACK_PREFS);
    expect(parsePlaybackPrefs('{bad json')).toEqual(DEFAULT_PLAYBACK_PREFS);
    expect(
      parsePlaybackPrefs(
        JSON.stringify({
          volume: 1.5,
          playbackRate: 1.25,
          repeatMode: 'track',
          crossfadeProfile: 'club',
        }),
      ),
    ).toEqual({
      volume: 1,
      playbackRate: 1.25,
      repeatMode: 'track',
      crossfadeProfile: 'club',
    });
  });

  it('counts non-empty guest crates accurately', () => {
    const counts = countLocalGuestTracks({
      'My Playlist': [makeTrack('a'), makeTrack('b')],
      Empty: [],
      'Late Night': [makeTrack('c')],
    });
    expect(counts).toEqual({ crateCount: 2, trackCount: 3 });
  });

  it('reconciles pinned slot indices on drag reorder and bulk remove', () => {
    const pinned = [
      { index: 1, trackId: 't1' },
      { index: 3, trackId: 't3' },
    ];

    const reordered = reconcilePinnedSlotsAfterReorder(pinned, 3, 0, 5);
    expect(reordered.map((s) => [s.trackId, s.index])).toEqual([
      ['t3', 0],
      ['t1', 2],
    ]);

    const afterBulk = reconcilePinnedSlotsAfterBulkRemove(pinned, new Set([0, 1]));
    expect(afterBulk.map((s) => [s.trackId, s.index])).toEqual([['t3', 1]]);

    const emptyPins: typeof pinned = [];
    expect(reconcilePinnedSlotsAfterReorder(emptyPins, 0, 2, 5)).toBe(emptyPins);
    expect(reconcilePinnedSlotsAfterBulkRemove(emptyPins, new Set([0, 1]))).toBe(emptyPins);
  });

  it('computes queue snapshot diff IDs when slots move or get inserted', () => {
    const prev = [makeQueued('a'), makeQueued('b'), makeQueued('c')];
    const next = [makeQueued('a'), makeQueued('d'), makeQueued('b')];
    const diff = computeQueueDiffIds(prev, next);
    expect(diff.has('a')).toBe(false);
    expect(diff.has('d')).toBe(true);
    expect(diff.has('b')).toBe(true);
  });

  it('classifies YouTube errors, crossfade profiles, and clamps A-B loops safely', () => {
    expect(classifyYouTubeErrorCode(101)).toBe('embed_restricted');
    expect(classifyYouTubeErrorCode(150)).toBe('embed_restricted');
    expect(isRecoverableYouTubeError('YouTube error 150: embedding disabled')).toBe(true);
    expect(getCrossfadeSeconds('smooth')).toBe(5);
    expect(inferCrossfadeProfile(8)).toBe('club');
    expect(clampAbLoopBounds({ startMs: 90_000, endMs: 180_000 }, 60_000)).toEqual({
      startMs: 59_500,
      endMs: null,
    });
  });
});
