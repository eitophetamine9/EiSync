import { describe, expect, it } from 'vitest';
import { rankFuzzyItems, scoreFuzzyMatch } from './fuzzyMatch';

describe('fuzzyMatch', () => {
  it('ranks exact matches above prefix matches above substring and subsequence matches', () => {
    const exact = scoreFuzzyMatch('zen', 'Zen');
    const prefix = scoreFuzzyMatch('zen', 'Zen Mode');
    const sub = scoreFuzzyMatch('zen', 'Toggle Zen Mode');
    const fuzzy = scoreFuzzyMatch('zmd', 'Zen Mode');
    const miss = scoreFuzzyMatch('xyz', 'Zen Mode');

    expect(exact).toBeGreaterThan(prefix);
    expect(prefix).toBeGreaterThan(sub);
    expect(sub).toBeGreaterThan(fuzzy);
    expect(fuzzy).toBeGreaterThan(0);
    expect(miss).toBe(0);
  });

  it('handles empty queries, empty targets, Unicode, and special characters safely', () => {
    expect(scoreFuzzyMatch('', 'Anything')).toBe(1);
    expect(scoreFuzzyMatch('   ', 'Anything')).toBe(1);
    expect(scoreFuzzyMatch('test', '')).toBe(0);
    expect(scoreFuzzyMatch('90s r&b', '90s R&B Rainy Night')).toBeGreaterThan(70);
    expect(scoreFuzzyMatch('café', 'Midnight Café')).toBeGreaterThan(50);

    const ranked = rankFuzzyItems(
      ['Toggle Zen Mode', 'Zen', 'Sleep Timer', 'Zen Garden'],
      'zen',
      (s) => s,
      3,
    );
    expect(ranked).toEqual(['Zen', 'Zen Garden', 'Toggle Zen Mode']);
  });
});
