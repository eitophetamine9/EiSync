import { describe, expect, it } from 'vitest';
import {
  computeRemainingSeconds,
  formatSleepCountdown,
  normalizeSleepMinutes,
} from './useSleepTimer';

describe('useSleepTimer helpers', () => {
  it('formats remaining countdown seconds cleanly as mm:ss including edge cases', () => {
    expect(formatSleepCountdown(0)).toBe('0:00');
    expect(formatSleepCountdown(-12)).toBe('0:00');
    expect(formatSleepCountdown(Number.NaN)).toBe('0:00');
    expect(formatSleepCountdown(65.9)).toBe('1:05');
    expect(formatSleepCountdown(1800)).toBe('30:00');
  });

  it('clamps and sanitizes sleep minute inputs across invalid and boundary values', () => {
    expect(normalizeSleepMinutes(0)).toBe(1);
    expect(normalizeSleepMinutes(-30)).toBe(1);
    expect(normalizeSleepMinutes(Number.NaN)).toBe(15);
    expect(normalizeSleepMinutes(Number.POSITIVE_INFINITY)).toBe(15);
    expect(normalizeSleepMinutes(999)).toBe(180);
    expect(normalizeSleepMinutes(30.4)).toBe(30);
  });

  it('computes wall-clock remaining seconds safely across clock jumps and invalid inputs', () => {
    const now = 1_000_000;
    expect(computeRemainingSeconds(null, now)).toBe(0);
    expect(computeRemainingSeconds(Number.NaN, now)).toBe(0);
    expect(computeRemainingSeconds(now - 5000, now)).toBe(0);
    expect(computeRemainingSeconds(now + 90_000, now)).toBe(90);
    expect(computeRemainingSeconds(now + 100, now)).toBe(1);
    expect(computeRemainingSeconds(now + 60_000, now + 120_000)).toBe(0);
  });
});
