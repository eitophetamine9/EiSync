import { describe, expect, it } from 'vitest';
import {
  generateUniquePlaylistName,
  isValidMixtapeSlug,
  mergePlaylistsDeduplicated,
  sortPlaylistTracks,
} from './playlistUtils';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    title: `Track ${overrides.id}`,
    artist: 'Artist A',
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

describe('playlistUtils', () => {
  it('sorts tracks by BPM and energy while pushing null or NaN values to the end', () => {
    const tNull = makeTrack({ id: 'null', bpm: null, energy: null, artist: 'Zed' });
    const tNaN = makeTrack({ id: 'nan', bpm: Number.NaN, energy: Number.NaN, artist: 'Amy' });
    const tSlow = makeTrack({ id: 'slow', bpm: 85, energy: 0.3, artist: 'Beta' });
    const tFast = makeTrack({ id: 'fast', bpm: 132, energy: 0.9, artist: 'Alpha' });

    expect(sortPlaylistTracks([tNull, tFast, tNaN, tSlow], 'bpm_asc').map((t) => t.id)).toEqual([
      'slow',
      'fast',
      'null',
      'nan',
    ]);
    expect(sortPlaylistTracks([tNull, tSlow, tFast], 'energy_desc').map((t) => t.id)).toEqual([
      'fast',
      'slow',
      'null',
    ]);
    expect(sortPlaylistTracks([tNull, tFast, tSlow], 'artist_asc').map((t) => t.id)).toEqual([
      'fast',
      'slow',
      'null',
    ]);
  });

  it('merges playlists removing exact ID and remastered canonical duplicates', () => {
    const a = makeTrack({ id: 'yt:1', title: 'Midnight City', artist: 'M83' });
    const b = makeTrack({ id: 'yt:2', title: 'Midnight City (2021 Remastered)', artist: 'M83' });
    const c = makeTrack({ id: 'yt:3', title: 'Wait', artist: 'M83' });

    const merged = mergePlaylistsDeduplicated([a], [a, b, c]);
    expect(merged.map((t) => t.id)).toEqual(['yt:1', 'yt:3']);
  });

  it('generates collision-free playlist names case-insensitively', () => {
    expect(generateUniquePlaylistName('Late Drive', ['late drive', 'Late Drive (2)'])).toBe(
      'Late Drive (3)',
    );
    expect(generateUniquePlaylistName('   ', [])).toBe('My Playlist');
  });

  it('validates mixtape slugs against strict lowercase alphanumeric-hyphen bounds', () => {
    expect(isValidMixtapeSlug('late-drive-a1b2c3')).toBe(true);
    expect(isValidMixtapeSlug('ab')).toBe(false);
    expect(isValidMixtapeSlug('UPPERCASE-1234')).toBe(false);
    expect(isValidMixtapeSlug('../etc/passwd')).toBe(false);
  });
});
