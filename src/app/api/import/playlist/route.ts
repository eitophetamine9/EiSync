import { checkBotId } from 'botid/server';
import { NextResponse, type NextRequest } from 'next/server';
import { checkRateLimit, getClientIpKey } from '@/lib/api/rateLimit';
import { apiError, parseJsonBody } from '@/lib/api/validation';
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
      return apiError('Access denied', 403);
    }
  }

  const rate = checkRateLimit(getClientIpKey(request, 'import:playlist'), 12, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Too many playlist imports. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      rate.retryAfterSeconds,
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return apiError('Authentication required to import playlists', 401);
  }

  const body = await parseJsonBody<ImportPlaylistBody>(request);
  if (!body) {
    return apiError('Invalid JSON request body.', 400);
  }

  const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
  const parsed = parsePlaylistUrl(rawUrl);

  if (!parsed) {
    return apiError('Enter a valid YouTube, YouTube Music, or Spotify playlist URL', 400);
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
    const rawMessage = error instanceof Error ? error.message : '';
    const safeMessage =
      rawMessage.includes('YouTube') ||
      rawMessage.includes('Spotify') ||
      rawMessage.includes('playlist') ||
      rawMessage.includes('quota')
        ? rawMessage.slice(0, 200)
        : 'Playlist import failed. Verify the playlist is public and try again.';
    return apiError(safeMessage, 502);
  }
}
