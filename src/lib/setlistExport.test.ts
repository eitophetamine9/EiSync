import { describe, expect, it } from 'vitest';
import { formatSetlistCsv, formatSetlistMarkdown, groupHistoryByDay } from './setlistExport';
import type { Track } from '@/types/track';

const specialTrack: Track = {
  id: 'yt:sp1',
  title: 'Dreams | "Live"\nCut, Pt. 1',
  artist: 'Fleetwood, Mac',
  durationMs: 257_000,
  artworkUrl: null,
  source: 'youtube',
  sourceId: 'sp1',
  isrc: null,
  moodTags: ['Chill'],
  energy: 0.62,
  bpm: 120,
};

describe('setlistExport', () => {
  it('handles empty setlists cleanly in both Markdown and CSV formats', () => {
    expect(formatSetlistMarkdown([])).toContain('No tracks played yet');
    expect(formatSetlistCsv([])).toBe('Index,PlayedAt,Artist,Title,Source,BPM,Energy');
  });

  it('escapes pipes, quotes, commas, and newlines in Markdown and CSV exports', () => {
    const entries = [{ track: specialTrack, playedAtMs: Date.UTC(2026, 5, 1, 14, 30) }];

    const md = formatSetlistMarkdown(entries);
    expect(md).toContain('Dreams \\| "Live" Cut, Pt. 1');
    expect(md).toContain('14:30');

    const csv = formatSetlistCsv(entries);
    expect(csv).toContain('"Fleetwood, Mac"');
    expect(csv).toContain('"Dreams | ""Live"" Cut, Pt. 1"');
  });

  it('groups entries cleanly into Today, Yesterday, and Earlier buckets', () => {
    const now = Date.UTC(2026, 5, 10, 12, 0);
    const grouped = groupHistoryByDay(
      [
        { track: specialTrack, playedAtMs: now - 1000 },
        { track: specialTrack, playedAtMs: now - 86_400_000 },
        { track: specialTrack, playedAtMs: now - 5 * 86_400_000 },
      ],
      now,
    );
    expect(grouped.map((g) => g.label)).toEqual(['Today', 'Yesterday', 'Earlier']);
  });
});
