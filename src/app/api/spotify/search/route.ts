import { NextResponse, type NextRequest } from 'next/server';
import { clearSpotifyCookies, setSpotifySessionCookie } from '@/lib/auth/spotifyCookies';
import {
  resolveValidSpotifySession,
  searchSpotifyTracks,
} from '@/lib/providers/spotifyProvider';
import { upsertTracksCache } from '@/lib/providers/youtubeProvider';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() ?? '';
  const limitParam = Number(searchParams.get('limit') ?? 12);
  const limit = Number.isFinite(limitParam) ? limitParam : 12;

  if (!query) {
    return NextResponse.json({ tracks: [], source: 'spotify', cachedCount: 0 });
  }

  const resolved = await resolveValidSpotifySession(request);
  if (!resolved) {
    const response = NextResponse.json(
      { error: 'Spotify session unavailable' },
      { status: 401 },
    );
    clearSpotifyCookies(response);
    return response;
  }

  try {
    const tracks = await searchSpotifyTracks(resolved.session.accessToken, query, limit);
    await upsertTracksCache(tracks);

    const response = NextResponse.json({
      tracks,
      source: 'spotify',
      cachedCount: 0,
    });

    if (resolved.refreshed) {
      setSpotifySessionCookie(response, resolved.session);
    }

    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Spotify search failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
