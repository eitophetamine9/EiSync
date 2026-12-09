import { describe, expect, it } from 'vitest';
import { rankFuzzyItems } from './fuzzyMatch';
import { findActiveLyricIndex, parseSyncedLrc } from './lrcParser';
import {
  isValidMixtapeSlug,
  mergePlaylistsDeduplicated,
  sortPlaylistTracks,
} from './playlistUtils';
import { formatSetlistCsv, formatSetlistMarkdown } from './setlistExport';
import { parseStudioThemePrefs } from './studioTheme';
import type { Track } from '@/types/track';

function makeTrack(overrides: Partial<Track> & { id: string }): Track {
  return {
    title: `Song ${overrides.id}`,
    artist: `Artist ${overrides.id}`,
    durationMs: 210_000,
    artworkUrl: null,
    source: 'youtube',
    sourceId: overrides.id,
    isrc: null,
    moodTags: ['Chill'],
    energy: 0.5,
    bpm: 112,
    ...overrides,
  };
}

describe('v1.4 end-to-end crate, setlist, synced lyrics, theme, and command palette workflows', () => {
  it('merges, sorts, exports setlists, resolves synced lyrics, and ranks palette commands', () => {
    const a = makeTrack({ id: 'yt:a', title: 'Sunset', artist: 'The Midnight', bpm: 108, energy: 0.72 });
    const dup = makeTrack({ id: 'yt:a2', title: 'Sunset (Remastered)', artist: 'The Midnight', bpm: 108, energy: 0.72 });
    const b = makeTrack({ id: 'yt:b', title: 'Days of Thunder', artist: 'The Midnight', bpm: 122, energy: 0.85 });

    const merged = mergePlaylistsDeduplicated([a], [dup, b]);
    expect(merged).toHaveLength(2);

    const sorted = sortPlaylistTracks(merged, 'bpm_desc');
    expect(sorted.map((t) => t.id)).toEqual(['yt:b', 'yt:a']);
    expect(isValidMixtapeSlug('midnight-drive-a1b2c3d4')).toBe(true);

    const entries = sorted.map((track, idx) => ({
      track,
      playedAtMs: Date.UTC(2026, 5, 1, 20, idx * 5),
    }));
    expect(formatSetlistMarkdown(entries)).toContain('Days of Thunder');
    expect(formatSetlistCsv(entries)).toContain('The Midnight');

    const lrc = parseSyncedLrc('[00:10.00]First verse\n[00:25.50]Chorus line');
    expect(findActiveLyricIndex(lrc, 26_000)).toBe(1);

    const commands = rankFuzzyItems(
      ['Open Zen Theater Mode', 'Start 30m Sleep Timer', 'Apply Warm Analog'],
      'zen',
      (label) => label,
    );
    expect(commands[0]).toBe('Open Zen Theater Mode');

    expect(parseStudioThemePrefs(JSON.stringify({ accent: 'amber', density: 'compact' }))).toEqual({
      accent: 'amber',
      density: 'compact',
    });
  });
});
