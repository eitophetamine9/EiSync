import { betterAuth } from 'better-auth';
import { nextCookies } from 'better-auth/next-js';
import { getPool, isDatabaseConfigured } from '@/lib/db/pool';

function createAuthInstance() {
  const googleClientId = process.env.GOOGLE_CLIENT_ID;
  const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

  return betterAuth({
    database: isDatabaseConfigured() ? getPool() : undefined,
    secret:
      process.env.BETTER_AUTH_SECRET ??
      process.env.AUTH_SECRET ??
      'dev-fallback-secret-change-in-production',
    baseURL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:3000',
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
