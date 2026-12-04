import { NextResponse, type NextRequest } from 'next/server';
import {
  SPOTIFY_STATE_COOKIE,
  setSpotifySessionCookie,
} from '@/lib/auth/spotifyCookies';

const SPOTIFY_BYO_CLIENT_COOKIE = 'eisync_spotify_byo_client_id';

interface SpotifyTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const errorParam = searchParams.get('error');
  const expectedState = request.cookies.get(SPOTIFY_STATE_COOKIE)?.value;

  if (errorParam || !code || !state || !expectedState || state !== expectedState) {
    const failed = NextResponse.redirect(`${origin}/deck?spotify_error=oauth_denied`);
    failed.cookies.delete(SPOTIFY_STATE_COOKIE);
    failed.cookies.delete(SPOTIFY_BYO_CLIENT_COOKIE);
    return failed;
  }

  const byoClientId = request.cookies.get(SPOTIFY_BYO_CLIENT_COOKIE)?.value;
  const clientId = byoClientId || process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return NextResponse.redirect(`${origin}/deck?spotify_error=misconfigured`);
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
  });

  const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!tokenRes.ok) {
    const failed = NextResponse.redirect(`${origin}/deck?spotify_error=token_exchange_failed`);
    failed.cookies.delete(SPOTIFY_STATE_COOKIE);
    failed.cookies.delete(SPOTIFY_BYO_CLIENT_COOKIE);
    return failed;
  }

  const payload = (await tokenRes.json()) as SpotifyTokenResponse;
  if (!payload.access_token || !payload.refresh_token) {
    const failed = NextResponse.redirect(`${origin}/deck?spotify_error=incomplete_tokens`);
    failed.cookies.delete(SPOTIFY_STATE_COOKIE);
    failed.cookies.delete(SPOTIFY_BYO_CLIENT_COOKIE);
    return failed;
  }

  const response = NextResponse.redirect(`${origin}/deck?spotify=connected`);
  response.cookies.delete(SPOTIFY_STATE_COOKIE);
  response.cookies.delete(SPOTIFY_BYO_CLIENT_COOKIE);
  setSpotifySessionCookie(response, {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAtMs: Date.now() + payload.expires_in * 1000,
  });

  return response;
}
