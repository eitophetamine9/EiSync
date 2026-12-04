import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { SPOTIFY_STATE_COOKIE } from '@/lib/auth/spotifyCookies';

const SPOTIFY_BYO_CLIENT_COOKIE = 'eisync_spotify_byo_client_id';

const SPOTIFY_SCOPES = [
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-library-read',
].join(' ');

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const byoClientId = searchParams.get('client_id')?.trim();
  const clientId = byoClientId || process.env.SPOTIFY_CLIENT_ID;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return NextResponse.json(
      { error: 'Spotify OAuth is optional and not configured on this server.' },
      { status: 503 },
    );
  }

  const state = randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    scope: SPOTIFY_SCOPES,
    redirect_uri: redirectUri,
    state,
    show_dialog: 'false',
  });

  const response = NextResponse.redirect(`https://accounts.spotify.com/authorize?${params.toString()}`);
  response.cookies.set(SPOTIFY_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });

  if (byoClientId) {
    response.cookies.set(SPOTIFY_BYO_CLIENT_COOKIE, byoClientId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 600,
    });
  }

  return response;
}
