import { describe, expect, it } from 'vitest';
import {
  exportPlaylistToCsv,
  exportPlaylistToM3u,
  parseTracklistText,
} from './playlistFormats';
import type { Track } from '@/types/track';

const SAMPLE_TRACK: Track = {
  id: 'youtube:abc123',
  title: 'Pink + White',
  artist: 'Frank Ocean',
  durationMs: 184_000,
  artworkUrl: null,
  source: 'youtube',
  sourceId: 'abc123',
  isrc: null,
  moodTags: ['Chill'],
  energy: 0.45,
  bpm: 96,
};

describe('playlistFormats', () => {
  it('exports valid M3U playlist lines with track metadata and URL', () => {
    const m3u = exportPlaylistToM3u([SAMPLE_TRACK], 'Late Night');
    expect(m3u).toContain('#EXTM3U');
    expect(m3u).toContain('#PLAYLIST:Late Night');
    expect(m3u).toContain('#EXTINF:184,Frank Ocean - Pink + White');
    expect(m3u).toContain('https://www.youtube.com/watch?v=abc123');
  });

  it('exports valid CSV rows with headers', () => {
    const csv = exportPlaylistToCsv([SAMPLE_TRACK]);
    expect(csv).toContain('Index,Title,Artist,Source,BPM,Energy,DurationSeconds');
    expect(csv).toContain('1,Pink + White,Frank Ocean,youtube,96,0.45,184');
  });

  it('parses numbered Artist - Title lines and ignores comments', () => {
    const parsed = parseTracklistText(
      '# My list\n1. Frank Ocean - Ivy\n2. SZA — Kill Bill\n3. Lauryn Hill - Ex-Factor',
    );
    expect(parsed).toEqual([
      { artist: 'Frank Ocean', title: 'Ivy' },
      { artist: 'SZA', title: 'Kill Bill' },
      { artist: 'Lauryn Hill', title: 'Ex-Factor' },
    ]);
  });
});
