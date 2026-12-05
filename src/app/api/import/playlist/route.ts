import { checkBotId } from 'botid/server';
import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser, getGoogleAccessTokenForUser } from '@/lib/auth/session';
import {
  importPublicSpotifyPlaylistAsYouTube,
  importYouTubePlaylist,
  parsePlaylistUrl,
  saveTracksToUserLibrary,
} from '@/lib/providers/playlistImporter';

interface ImportPlaylistBody {
  url?: string;
  useGoogleToken?: boolean;
}

export async function POST(request: NextRequest) {
  if (process.env.VERCEL === '1') {
    const { isBot } = await checkBotId();
    if (isBot) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required to import playlists' }, { status: 401 });
  }

  const body = (await request.json()) as ImportPlaylistBody;
  const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
  const parsed = parsePlaylistUrl(rawUrl);

  if (!parsed) {
    return NextResponse.json(
      { error: 'Enter a valid YouTube, YouTube Music, or Spotify playlist URL' },
      { status: 400 },
    );
  }

  try {
    if (parsed.provider === 'youtube') {
      const googleToken = body.useGoogleToken
        ? await getGoogleAccessTokenForUser(user.id)
        : null;
      const tracks = await importYouTubePlaylist(parsed.playlistId, googleToken);
      await saveTracksToUserLibrary(user.id, tracks, rawUrl);
      return NextResponse.json({ provider: 'youtube', tracks });
    }

    const tracks = await importPublicSpotifyPlaylistAsYouTube(parsed.playlistId);
    await saveTracksToUserLibrary(user.id, tracks, rawUrl);
    return NextResponse.json({ provider: 'spotify', tracks });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Playlist import failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
