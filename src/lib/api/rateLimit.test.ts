import { afterEach, describe, expect, it } from 'vitest';
import { checkRateLimit, resetRateLimitStore } from './rateLimit';

describe('sliding-window API rate limiter', () => {
  afterEach(() => {
    resetRateLimitStore();
  });

  it('allows requests up to the configured max within a window', () => {
    const t0 = 1_700_000_000_000;
    const r1 = checkRateLimit('test:1', 2, 60_000, t0);
    const r2 = checkRateLimit('test:1', 2, 60_000, t0 + 100);
    const r3 = checkRateLimit('test:1', 2, 60_000, t0 + 200);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThanOrEqual(59);
  });

  it('resets availability after the sliding window expires', () => {
    const t0 = 1_700_000_000_000;
    checkRateLimit('test:2', 1, 10_000, t0);
    expect(checkRateLimit('test:2', 1, 10_000, t0 + 5_000).allowed).toBe(false);
    expect(checkRateLimit('test:2', 1, 10_000, t0 + 10_001).allowed).toBe(true);
  });

  it('isolates different keys independently', () => {
    const t0 = 1_700_000_000_000;
    checkRateLimit('scopeA:1.2.3.4', 1, 60_000, t0);
    expect(checkRateLimit('scopeA:1.2.3.4', 1, 60_000, t0 + 10).allowed).toBe(false);
    expect(checkRateLimit('scopeB:1.2.3.4', 1, 60_000, t0 + 10).allowed).toBe(true);
  });
});
