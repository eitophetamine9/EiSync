import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { getPool, isDatabaseConfigured } from '@/lib/db/pool';

const MIN_PRODUCTION_SECRET_LENGTH = 32;

export function resolveAuthSecret(): string {
  const configured =
    process.env.BETTER_AUTH_SECRET?.trim() || process.env.AUTH_SECRET?.trim() || '';
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction) {
    if (configured.length < MIN_PRODUCTION_SECRET_LENGTH) {
      throw new Error(
        'BETTER_AUTH_SECRET (or AUTH_SECRET) must be set to at least 32 characters in production.',
      );
    }
    return configured;
  }

  return configured || 'dev-fallback-secret-change-in-production-32ch';
}

export function resolveTrustedOrigins(): string[] {
  const isProduction = process.env.NODE_ENV === 'production';
  const candidates = [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined,
    ...(isProduction ? [] : ['http://127.0.0.1:3000', 'http://localhost:3000']),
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

export function resolveBaseUrl(): string {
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
  const isProduction = process.env.NODE_ENV === 'production';

  return betterAuth({
    database: isDatabaseConfigured() ? getPool() : undefined,
    secret: resolveAuthSecret(),
    baseURL: resolveBaseUrl(),
    trustedOrigins: resolveTrustedOrigins(),
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
      },
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 30,
    },
    advanced: {
      cookiePrefix: 'eisync',
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: isProduction,
        path: '/',
      },
    },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
    },
    socialProviders:
      googleClientId && googleClientSecret
        ? {
            google: {
              clientId: googleClientId,
              clientSecret: googleClientSecret,
              prompt: 'select_account',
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
