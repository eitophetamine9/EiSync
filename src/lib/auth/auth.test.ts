import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveAuthSecret, resolveBaseUrl, resolveTrustedOrigins } from './auth';

describe('auth security configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('throws in production when no auth secret is configured', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BETTER_AUTH_SECRET', '');
    vi.stubEnv('AUTH_SECRET', '');

    expect(() => resolveAuthSecret()).toThrow(/at least 32 characters/i);
  });

  it('throws in production when auth secret is shorter than 32 characters', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BETTER_AUTH_SECRET', 'too-short-secret');
    vi.stubEnv('AUTH_SECRET', '');

    expect(() => resolveAuthSecret()).toThrow(/at least 32 characters/i);
  });

  it('accepts a 32+ character secret in production', () => {
    const strongSecret = 'a'.repeat(32);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BETTER_AUTH_SECRET', strongSecret);

    expect(resolveAuthSecret()).toBe(strongSecret);
  });

  it('provides a local fallback secret outside production', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BETTER_AUTH_SECRET', '');
    vi.stubEnv('AUTH_SECRET', '');

    expect(resolveAuthSecret().length).toBeGreaterThanOrEqual(32);
  });

  it('excludes localhost origins from trustedOrigins in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('BETTER_AUTH_URL', 'https://eisync.vercel.app/');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    vi.stubEnv('VERCEL_URL', '');
    vi.stubEnv('VERCEL_BRANCH_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'eisync.vercel.app');

    const origins = resolveTrustedOrigins();
    expect(origins).toEqual(['https://eisync.vercel.app']);
    expect(origins).not.toContain('http://localhost:3000');
    expect(origins).not.toContain('http://127.0.0.1:3000');
  });

  it('includes localhost origins in development', () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('BETTER_AUTH_URL', '');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '');
    vi.stubEnv('VERCEL_URL', '');
    vi.stubEnv('VERCEL_BRANCH_URL', '');
    vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', '');

    const origins = resolveTrustedOrigins();
    expect(origins).toContain('http://localhost:3000');
    expect(origins).toContain('http://127.0.0.1:3000');
  });

  it('normalizes trailing slashes in resolveBaseUrl', () => {
    vi.stubEnv('BETTER_AUTH_URL', 'https://eisync.vercel.app///');

    expect(resolveBaseUrl()).toBe('https://eisync.vercel.app');
  });
});
