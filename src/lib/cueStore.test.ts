import { describe, expect, it } from 'vitest';
import {
  formatCueTimestamp,
  parseStoredCuesMap,
  sanitizeCueLabel,
  upsertTrackCue,
} from './cueStore';

describe('cueStore', () => {
  it('formats cue timestamps and sanitizes labels across edge cases', () => {
    expect(formatCueTimestamp(-500)).toBe('0:00');
    expect(formatCueTimestamp(Number.NaN)).toBe('0:00');
    expect(formatCueTimestamp(125_400)).toBe('2:05');

    expect(sanitizeCueLabel('   \n\t  ')).toBe('Cue');
    expect(sanitizeCueLabel('Drop\n\tSection   1')).toBe('Drop Section 1');
    expect(sanitizeCueLabel('A'.repeat(100)).length).toBe(40);
  });

  it('clamps positions, sorts ascending, deduplicates within 1s, and caps cue count', () => {
    let cues = upsertTrackCue([], 'yt:1', 90_000, 'Chorus', 180_000);
    cues = upsertTrackCue(cues, 'yt:1', 90_400, 'Big Chorus', 180_000);
    expect(cues).toHaveLength(1);
    expect(cues[0]?.label).toBe('Big Chorus');

    cues = upsertTrackCue(cues, 'yt:1', 999_999, 'Outro', 180_000);
    expect(cues[1]?.positionMs).toBe(180_000);

    cues = upsertTrackCue(cues, 'yt:1', -5000, 'Intro', 180_000);
    expect(cues[0]?.positionMs).toBe(0);
    expect(cues.map((c) => c.label)).toEqual(['Intro', 'Big Chorus', 'Outro']);

    expect(upsertTrackCue(cues, 'yt:1', Number.NaN, 'Bad')).toHaveLength(3);
  });

  it('recovers cleanly from corrupt localStorage JSON and filters malformed cue entries', () => {
    expect(parseStoredCuesMap('{invalid')).toEqual({});
    expect(parseStoredCuesMap(null)).toEqual({});
    const parsed = parseStoredCuesMap(
      JSON.stringify({
        'yt:1': [
          { id: 'c2', trackId: 'yt:1', positionMs: 60_000, label: 'Drop', createdAtMs: 1 },
          { id: 'bad', positionMs: 'oops' },
          { id: 'c1', trackId: 'yt:1', positionMs: 10_000, label: 'Intro', createdAtMs: 1 },
        ],
      }),
    );
    expect(parsed['yt:1']?.map((c) => c.id)).toEqual(['c1', 'c2']);
  });
});
