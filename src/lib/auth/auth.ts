import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { getPool, isDatabaseConfigured } from '@/lib/db/pool';

function resolveTrustedOrigins(): string[] {
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    'http://127.0.0.1:3000',
    'http://localhost:3000',
  ];

  const origins = new Set<string>();
  for (const entry of candidates) {
    const trimmed = entry?.trim().replace(/\/+$/, '');
    if (trimmed) {
      origins.add(trimmed);
    }
  }
  return Array.from(origins);
}

function resolveBaseUrl(): string {
  const raw =
    process.env.BETTER_AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : 'http://localhost:3000');
  return raw.replace(/\/+$/, '');
}

function createAuthInstance() {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  return betterAuth({
    database: isDatabaseConfigured() ? getPool() : undefined,
    secret:
      process.env.BETTER_AUTH_SECRET ??
      process.env.AUTH_SECRET ??
      'dev-fallback-secret-change-in-production',
    baseURL: resolveBaseUrl(),
    trustedOrigins: resolveTrustedOrigins(),
    emailAndPassword: {
      enabled: true,
    },
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
              scope: [
                'openid',
                'email',
                'profile',
                'https://www.googleapis.com/auth/youtube.readonly',
              ],
            },
          }
        : undefined,
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof createAuthInstance>;

declare global {
  var __eisyncAuth: AuthInstance | undefined;
}

export function getAuth(): AuthInstance {
  if (!globalThis.__eisyncAuth) {
    globalThis.__eisyncAuth = createAuthInstance();
  }
  return globalThis.__eisyncAuth;
}
