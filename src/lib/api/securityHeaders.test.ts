import { describe, expect, it } from 'vitest';
import nextConfig from '../../../next.config';

describe('security headers configuration', () => {
  it('enforces strict CSP, HSTS, COOP, no-sniff, and auth no-store headers', async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    const rules = await nextConfig.headers?.();
    expect(Array.isArray(rules)).toBe(true);

    const globalRule = rules?.find((rule) => rule.source === '/(.*)');
    expect(globalRule).toBeDefined();

    const headerMap = new Map(
      (globalRule?.headers ?? []).map((entry) => [entry.key.toLowerCase(), entry.value]),
    );

    const csp = headerMap.get('content-security-policy') ?? '';
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'self'");
    expect(csp).toContain('https://accounts.google.com');
    expect(csp).toContain('https://www.youtube.com');
    expect(headerMap.get('x-content-type-options')).toBe('nosniff');
    expect(headerMap.get('cross-origin-opener-policy')).toBe('same-origin-allow-popups');
    expect(headerMap.get('strict-transport-security')).toContain('max-age=63072000');

    const authRule = rules?.find((rule) => rule.source.includes('auth'));
    expect(authRule).toBeDefined();
    const authCache = authRule?.headers.find((h) => h.key.toLowerCase() === 'cache-control')?.value;
    expect(authCache).toContain('no-store');
  });
});
