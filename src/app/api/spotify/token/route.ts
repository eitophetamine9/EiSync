import { NextResponse, type NextRequest } from 'next/server';
import {
  SPOTIFY_TOKEN_COOKIE,
  clearSpotifyCookies,
  decryptSpotifySession,
  setSpotifySessionCookie,
} from '@/lib/auth/spotifyCookies';

const REFRESH_BUFFER_MS = 60_000;

interface SpotifyRefreshResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

export async function GET(request: NextRequest) {
  const cookieValue = request.cookies.get(SPOTIFY_TOKEN_COOKIE)?.value;
  if (!cookieValue) {
    return NextResponse.json({ connected: false, accessToken: null }, { status: 401 });
  }

  const session = decryptSpotifySession(cookieValue);
  if (!session) {
    const response = NextResponse.json({ connected: false, accessToken: null }, { status: 401 });
    clearSpotifyCookies(response);
    return response;
  }

  if (session.expiresAtMs - Date.now() > REFRESH_BUFFER_MS) {
    return NextResponse.json({
      connected: true,
      accessToken: session.accessToken,
      expiresAtMs: session.expiresAtMs,
    });
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.json({ error: 'Spotify credentials missing.' }, { status: 503 });
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
  });

  const refreshRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!refreshRes.ok) {
    const response = NextResponse.json({ connected: false, accessToken: null }, { status: 401 });
    clearSpotifyCookies(response);
    return response;
  }

  const refreshed = (await refreshRes.json()) as SpotifyRefreshResponse;
  const updatedSession = {
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token ?? session.refreshToken,
    expiresAtMs: Date.now() + refreshed.expires_in * 1000,
  };

  const response = NextResponse.json({
    connected: true,
    accessToken: updatedSession.accessToken,
    expiresAtMs: updatedSession.expiresAtMs,
  });
  setSpotifySessionCookie(response, updatedSession);
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ connected: false });
  clearSpotifyCookies(response);
  return response;
}
