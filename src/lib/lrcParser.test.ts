import { describe, expect, it } from 'vitest';
import { findActiveLyricIndex, parseSyncedLrc } from './lrcParser';

describe('lrcParser', () => {
  it('parses multi-timestamp tags, 1-to-3 digit fractional ms, and sorts out-of-order lines', () => {
    const raw = [
      '[ar:Artist Name]',
      '[00:15.5]Second line',
      '[00:05.05][00:25.125]Repeated chorus',
      '[00:99.00]Invalid seconds ignored',
      '[00:10.00]   ',
      'Plain non-timestamp line',
    ].join('\n');

    const lines = parseSyncedLrc(raw);
    expect(lines).toEqual([
      { timeMs: 5_050, text: 'Repeated chorus' },
      { timeMs: 15_500, text: 'Second line' },
      { timeMs: 25_125, text: 'Repeated chorus' },
    ]);
  });

  it('resolves active lyric index cleanly via binary search across boundary times', () => {
    const lines = parseSyncedLrc('[00:05.00]One\n[00:10.00]Two\n[00:20.00]Three');

    expect(findActiveLyricIndex([], 1000)).toBe(-1);
    expect(findActiveLyricIndex(lines, Number.NaN)).toBe(-1);
    expect(findActiveLyricIndex(lines, 2000)).toBe(-1);
    expect(findActiveLyricIndex(lines, 5000)).toBe(0);
    expect(findActiveLyricIndex(lines, 14_999)).toBe(1);
    expect(findActiveLyricIndex(lines, 999_999)).toBe(2);
  });

  it('returns empty array for null, empty, or malformed LRC inputs', () => {
    expect(parseSyncedLrc(null)).toEqual([]);
    expect(parseSyncedLrc('')).toEqual([]);
    expect(parseSyncedLrc('[bad:tag] Hello')).toEqual([]);
  });
});
