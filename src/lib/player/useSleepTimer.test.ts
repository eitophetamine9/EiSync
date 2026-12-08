import { describe, expect, it } from 'vitest';
import { computeRemainingSeconds, formatSleepCountdown } from './useSleepTimer';

describe('useSleepTimer helpers', () => {
  it('formats remaining countdown seconds cleanly as mm:ss', () => {
    expect(formatSleepCountdown(0)).toBe('0:00');
    expect(formatSleepCountdown(65)).toBe('1:05');
    expect(formatSleepCountdown(1800)).toBe('30:00');
  });

  it('computes remaining seconds safely without negatives', () => {
    const now = 1_000_000;
    expect(computeRemainingSeconds(null, now)).toBe(0);
    expect(computeRemainingSeconds(now - 5000, now)).toBe(0);
    expect(computeRemainingSeconds(now + 90_000, now)).toBe(90);
  });
});
