import { describe, expect, it } from 'vitest';
import {
  extractPlayableYouTubeId,
  formatMixtapePlainTracklist,
  summarizeMixtapeTelemetry,
} from './mixtapeHelpers';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track>): Track {
  return {
    id: 'yt:dQw4w9WgXcQ',
    title: 'Resonance',
    artist: 'HOME',
    durationMs: 212_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: 'dQw4w9WgXcQ',
    youtubeVideoId: 'dQw4w9WgXcQ',
    isrc: null,
    moodTags: ['Ambient'],
    energy: 0.6,
    bpm: 100,
    ...overrides,
  };
}

describe('mixtapeHelpers', () => {
  it('summarizes track count, duration, avg BPM, and avg energy', () => {
    const summary = summarizeMixtapeTelemetry([
      makeTrack({ durationMs: 200_000, bpm: 100, energy: 0.4 }),
      makeTrack({ id: 'yt:2', durationMs: 250_000, bpm: 120, energy: 0.8 }),
    ]);

    expect(summary).toEqual({
      trackCount: 2,
      totalDurationMs: 450_000,
      avgBpm: 110,
      avgEnergyPct: 60,
    });
  });

  it('formats numbered plain-text tracklists cleanly', () => {
    const text = formatMixtapePlainTracklist('Night Drive', [
      makeTrack({ artist: 'Kavinsky', title: 'Nightcall' }),
    ]);
    expect(text).toContain('Night Drive (1 tracks)');
    expect(text).toContain('01. Kavinsky - Nightcall');
  });

  it('extracts only valid 11-char YouTube video IDs', () => {
    expect(extractPlayableYouTubeId(makeTrack({ youtubeVideoId: 'abcDEF12345' }))).toBe(
      'abcDEF12345',
    );
    expect(
      extractPlayableYouTubeId(makeTrack({ source: 'spotify', sourceId: 'sp123', youtubeVideoId: null })),
    ).toBeNull();
  });
});
