import { describe, expect, it } from 'vitest';
import {
  analyzeCrateHealth,
  deduplicateCrateTracks,
  hasValidPlayableId,
} from './crateHealthAnalyzer';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track>): Track {
  return {
    id: 'yt:dQw4w9WgXcQ',
    title: 'Midnight City',
    artist: 'M83',
    durationMs: 243_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: 'dQw4w9WgXcQ',
    youtubeVideoId: 'dQw4w9WgXcQ',
    isrc: null,
    moodTags: ['Drive'],
    energy: 0.78,
    bpm: 105,
    ...overrides,
  };
}

describe('crateHealthAnalyzer', () => {
  it('validates 11-char YouTube video IDs accurately', () => {
    expect(hasValidPlayableId(makeTrack({ sourceId: 'dQw4w9WgXcQ', youtubeVideoId: 'dQw4w9WgXcQ' }))).toBe(true);
    expect(hasValidPlayableId(makeTrack({ sourceId: 'bad-id', youtubeVideoId: null }))).toBe(false);
    expect(hasValidPlayableId(makeTrack({ source: 'spotify', sourceId: '3n3Ppam7vgaVa1iaRUc9Lp', youtubeVideoId: null }))).toBe(true);
  });

  it('detects canonical duplicates, unembeddable IDs, and broken links', () => {
    const tracks: Track[] = [
      makeTrack({ id: 't1', title: 'Midnight City', artist: 'M83', youtubeVideoId: 'dQw4w9WgXcQ' }),
      makeTrack({ id: 't2', title: 'Midnight City (Remastered 2021)', artist: 'M83', youtubeVideoId: 'abc12345678' }),
      makeTrack({ id: 't3', title: 'Broken Song', artist: 'Test', sourceId: 'invalid', youtubeVideoId: null, bpm: null }),
      makeTrack({ id: 't4', title: 'Blocked Song', artist: 'Label', sourceId: 'xyz98765432', youtubeVideoId: 'xyz98765432' }),
    ];

    const report = analyzeCrateHealth(tracks, new Set(['xyz98765432']));
    expect(report.isHealthy).toBe(false);
    expect(report.duplicateIds).toEqual(['t2']);
    expect(report.brokenTrackIds).toEqual(['t3', 't4']);
    expect(report.missingTelemetryCount).toBe(1);
  });

  it('deduplicates crate tracks keeping the first canonical occurrence', () => {
    const tracks: Track[] = [
      makeTrack({ id: 't1', title: 'Nightcall', artist: 'Kavinsky' }),
      makeTrack({ id: 't2', title: 'Nightcall (Official Audio)', artist: 'Kavinsky' }),
      makeTrack({ id: 't3', title: 'Resonance', artist: 'HOME' }),
    ];

    const { cleaned, removedTracks } = deduplicateCrateTracks(tracks);
    expect(cleaned.map((t) => t.id)).toEqual(['t1', 't3']);
    expect(removedTracks.map((t) => t.id)).toEqual(['t2']);
  });
});
