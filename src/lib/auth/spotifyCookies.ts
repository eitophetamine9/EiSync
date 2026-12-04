import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import type { NextResponse } from 'next/server';

export const SPOTIFY_TOKEN_COOKIE = 'eisync_spotify_session';
export const SPOTIFY_STATE_COOKIE = 'eisync_spotify_state';

export interface SpotifyTokenSession {
  accessToken: string;
  refreshToken: string;
  expiresAtMs: number;
}

function getDerivedKey(): Buffer {
  const secret = process.env.EISYNC_COOKIE_SECRET;
  if (!secret) {
    throw new Error('Missing EISYNC_COOKIE_SECRET');
  }
  return createHash('sha256').update(secret).digest();
}

export function encryptSpotifySession(session: SpotifyTokenSession): string {
  const iv = randomBytes(12);
  const key = getDerivedKey();
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(session), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return Buffer.concat([iv, authTag, encrypted]).toString('base64url');
}

export function decryptSpotifySession(token: string): SpotifyTokenSession | null {
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length <= 28) {
      return null;
    }
    const iv = raw.subarray(0, 12);
    const authTag = raw.subarray(12, 28);
    const ciphertext = raw.subarray(28);
    const key = getDerivedKey();
    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as Partial<SpotifyTokenSession>;

    if (
      typeof parsed.accessToken !== 'string' ||
      typeof parsed.refreshToken !== 'string' ||
      typeof parsed.expiresAtMs !== 'number'
    ) {
      return null;
    }

    return {
      accessToken: parsed.accessToken,
      refreshToken: parsed.refreshToken,
      expiresAtMs: parsed.expiresAtMs,
    };
  } catch {
    return null;
  }
}

export function setSpotifySessionCookie(response: NextResponse, session: SpotifyTokenSession): void {
  const encrypted = encryptSpotifySession(session);
  response.cookies.set(SPOTIFY_TOKEN_COOKIE, encrypted, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSpotifyCookies(response: NextResponse): void {
  response.cookies.delete(SPOTIFY_TOKEN_COOKIE);
  response.cookies.delete(SPOTIFY_STATE_COOKIE);
}
