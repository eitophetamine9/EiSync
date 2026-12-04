import { headers } from 'next/headers';
import { getAuth } from '@/lib/auth/auth';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const auth = getAuth();
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return null;
    }

    return {
      id: session.user.id,
      email: session.user.email,
      name: session.user.name,
    };
  } catch {
    return null;
  }
}

export async function getGoogleAccessTokenForUser(userId: string): Promise<string | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const rows = await queryDb<{ accessToken: string | null }>(
      `SELECT "accessToken"
       FROM public."account"
       WHERE "userId" = $1 AND "providerId" = 'google'
       ORDER BY "updatedAt" DESC
       LIMIT 1`,
      [userId],
    );
    return rows[0]?.accessToken ?? null;
  } catch {
    return null;
  }
}
