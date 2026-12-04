import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import { buildCanonicalTrackId } from '@/lib/providers/types';
import {
  fetchYouTubeVideosByIds,
  searchYouTubeTracksWithCache,
  upsertTracksCache,
} from '@/lib/providers/youtubeProvider';
import type { Track } from '@/types/track';

export type ParsedPlaylistSource =
  | { provider: 'youtube'; playlistId: string }
  | { provider: 'spotify'; playlistId: string };

interface SpotifyEmbedTrack {
  uri?: string;
  title?: string;
  subtitle?: string;
  duration?: number;
}

export function parsePlaylistUrl(rawUrl: string): ParsedPlaylistSource | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  const spotifyUriMatch = /^spotify:playlist:([a-zA-Z0-9]+)$/.exec(trimmed);
  if (spotifyUriMatch?.[1]) {
    return { provider: 'spotify', playlistId: spotifyUriMatch[1] };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host.includes('spotify.com')) {
    const match = /\/playlist\/([a-zA-Z0-9]+)/.exec(parsed.pathname);
    if (match?.[1]) {
      return { provider: 'spotify', playlistId: match[1] };
    }
  }

  if (host.includes('youtube.com') || host.includes('youtu.be')) {
    const listId = parsed.searchParams.get('list')?.trim();
    if (listId && /^[a-zA-Z0-9_-]+$/.test(listId)) {
      return { provider: 'youtube', playlistId: listId };
    }
  }

  return null;
}

export async function importYouTubePlaylist(
  playlistId: string,
  accessToken?: string | null,
  maxItems = 25,
): Promise<Track[]> {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!accessToken && !apiKey) {
    throw new Error('YOUTUBE_API_KEY or Google YouTube OAuth token is required.');
  }

  const params = new URLSearchParams({
    part: 'contentDetails',
    playlistId,
    maxResults: String(Math.min(Math.max(1, maxItems), 50)),
  });
  if (!accessToken && apiKey) {
    params.set('key', apiKey);
  }

  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/playlistItems?${params.toString()}`,
    {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      cache: 'no-store',
    },
  );

  if (!res.ok) {
    throw new Error(`YouTube playlist import failed with status ${res.status}`);
  }

  const json = (await res.json()) as {
    items?: Array<{ contentDetails?: { videoId?: string } }>;
  };

  const videoIds = (json.items ?? [])
    .map((item) => item.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id));

  const tracks = await fetchYouTubeVideosByIds(videoIds, accessToken);
  await upsertTracksCache(tracks);
  return tracks;
}

async function fetchPublicSpotifyEmbedTracks(playlistId: string): Promise<SpotifyEmbedTrack[]> {
  const res = await fetch(`https://open.spotify.com/embed/playlist/${encodeURIComponent(playlistId)}`, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; EiSync/1.0)',
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`Unable to read public Spotify playlist (${res.status})`);
  }

  const html = await res.text();
  const nextDataMatch = /<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/.exec(
    html,
  );
  if (!nextDataMatch?.[1]) {
    throw new Error('Public Spotify playlist metadata unavailable');
  }

  const parsed = JSON.parse(nextDataMatch[1]) as {
    props?: {
      pageProps?: {
        state?: {
          data?: {
            entity?: {
              trackList?: SpotifyEmbedTrack[];
            };
          };
        };
      };
    };
  };

  return parsed.props?.pageProps?.state?.data?.entity?.trackList ?? [];
}

async function findCachedYouTubeMatch(spotifyId: string): Promise<string | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  try {
    const rows = await queryDb<{ youtube_video_id: string | null }>(
      `SELECT youtube_video_id
       FROM public.tracks_cache
       WHERE source = 'spotify' AND source_id = $1 AND youtube_video_id IS NOT NULL
       LIMIT 1`,
      [spotifyId],
    );
    return rows[0]?.youtube_video_id ?? null;
  } catch {
    return null;
  }
}

export async function importPublicSpotifyPlaylistAsYouTube(
  playlistId: string,
  maxItems = 20,
): Promise<Track[]> {
  const rawTracks = (await fetchPublicSpotifyEmbedTracks(playlistId)).slice(0, maxItems);
  const resolvedTracks: Track[] = [];

  for (const item of rawTracks) {
    const title = item.title?.trim();
    const artist = item.subtitle?.trim() || 'Unknown Artist';
    const spotifyId = item.uri?.replace('spotify:track:', '').trim() ?? '';
    if (!title || !spotifyId) {
      continue;
    }

    let youtubeVideoId = await findCachedYouTubeMatch(spotifyId);
    let artworkUrl: string | null = null;
    let durationMs = item.duration ?? 0;

    if (!youtubeVideoId) {
      const searchResult = await searchYouTubeTracksWithCache(`${title} ${artist}`, 1).catch(
        () => ({ tracks: [] as Track[], source: 'youtube' as const, cachedCount: 0 }),
      );
      const bestMatch = searchResult.tracks[0];
      if (bestMatch) {
        youtubeVideoId = bestMatch.sourceId;
        artworkUrl = bestMatch.artworkUrl;
        if (!durationMs) {
          durationMs = bestMatch.durationMs;
        }
      }
    }

    const spotifyRecord: Track = {
      id: buildCanonicalTrackId('spotify', spotifyId),
      title,
      artist,
      durationMs,
      artworkUrl,
      source: 'spotify',
      sourceId: spotifyId,
      youtubeVideoId,
      isrc: null,
      moodTags: [],
      energy: null,
      bpm: null,
    };

    await upsertTracksCache([spotifyRecord]);

    resolvedTracks.push(
      youtubeVideoId
        ? {
            ...spotifyRecord,
            id: buildCanonicalTrackId('youtube', youtubeVideoId),
            source: 'youtube',
            sourceId: youtubeVideoId,
            youtubeVideoId,
            spotifySourceId: spotifyId,
          }
        : spotifyRecord,
    );
  }

  return resolvedTracks;
}

export async function saveTracksToUserLibrary(
  userId: string,
  tracks: Track[],
  originPlaylistUrl: string,
): Promise<void> {
  if (!isDatabaseConfigured() || tracks.length === 0) {
    return;
  }

  const trackIds = await upsertTracksCache(tracks);
  for (const trackId of trackIds) {
    await queryDb(
      `INSERT INTO public.user_library_tracks (user_id, track_id, origin_playlist_url)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, track_id) DO NOTHING`,
      [userId, trackId, originPlaylistUrl.slice(0, 2048)],
    );
  }
}
