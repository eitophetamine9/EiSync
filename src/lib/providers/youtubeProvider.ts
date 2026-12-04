import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { buildCanonicalTrackId, parseIsoDurationToMs } from '@/lib/providers/types';
import type { Track, TrackSearchResult } from '@/types/track';

interface YouTubeSearchItem {
  id?: { videoId?: string };
}

interface YouTubeVideoItem {
  id: string;
  snippet?: {
    title?: string;
    channelTitle?: string;
    thumbnails?: {
      high?: { url?: string };
      medium?: { url?: string };
      default?: { url?: string };
    };
  };
  contentDetails?: {
    duration?: string;
  };
}

interface CachedTrackRow {
  source: 'spotify' | 'youtube';
  source_id: string;
  title: string;
  artist: string;
  duration_ms: number;
  artwork_url: string | null;
  isrc: string | null;
  mood_tags: string[] | null;
  energy: number | null;
  bpm: number | null;
}

function mapCachedRowToTrack(row: CachedTrackRow): Track {
  return {
    id: buildCanonicalTrackId(row.source, row.source_id),
    title: row.title,
    artist: row.artist,
    durationMs: row.duration_ms,
    artworkUrl: row.artwork_url,
    source: row.source,
    sourceId: row.source_id,
    isrc: row.isrc,
    moodTags: row.mood_tags ?? [],
    energy: row.energy,
    bpm: row.bpm,
  };
}

export function normalizeYouTubeVideo(video: YouTubeVideoItem): Track {
  const title = video.snippet?.title?.trim() || 'Untitled Video';
  const artist = video.snippet?.channelTitle?.replace(/\s*-\s*Topic$/i, '').trim() || 'YouTube';
  const artworkUrl =
    video.snippet?.thumbnails?.high?.url ??
    video.snippet?.thumbnails?.medium?.url ??
    video.snippet?.thumbnails?.default?.url ??
    null;
  const durationMs = parseIsoDurationToMs(video.contentDetails?.duration ?? '');

  return {
    id: buildCanonicalTrackId('youtube', video.id),
    title,
    artist,
    durationMs,
    artworkUrl,
    source: 'youtube',
    sourceId: video.id,
    isrc: null,
    moodTags: [],
    energy: null,
    bpm: null,
  };
}

async function readCachedYouTubeTracks(query: string, limit: number): Promise<Track[]> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return [];
  }

  try {
    const supabase = createSupabaseAdminClient();
    const safePattern = `%${query.replace(/[%_]/g, '')}%`;
    const { data, error } = await supabase
      .from('tracks_cache')
      .select(
        'source, source_id, title, artist, duration_ms, artwork_url, isrc, mood_tags, energy, bpm',
      )
      .eq('source', 'youtube')
      .gt('expires_at', new Date().toISOString())
      .or(`title.ilike.${safePattern},artist.ilike.${safePattern}`)
      .limit(limit);

    if (error || !data) {
      return [];
    }

    return (data as CachedTrackRow[]).map(mapCachedRowToTrack);
  } catch {
    return [];
  }
}

export async function upsertTracksCache(tracks: Track[]): Promise<void> {
  if (
    tracks.length === 0 ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.SUPABASE_SERVICE_ROLE_KEY
  ) {
    return;
  }

  try {
    const supabase = createSupabaseAdminClient();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const rows = tracks.map((track) => ({
      source: track.source,
      source_id: track.sourceId,
      title: track.title.slice(0, 500),
      artist: track.artist.slice(0, 300),
      duration_ms: Math.max(0, Math.round(track.durationMs)),
      artwork_url: track.artworkUrl,
      isrc: track.isrc,
      mood_tags: track.moodTags,
      energy: track.energy,
      bpm: track.bpm,
      cached_at: new Date().toISOString(),
      expires_at: expiresAt,
    }));

    await supabase.from('tracks_cache').upsert(rows, {
      onConflict: 'source,source_id',
    });
  } catch {
    // Caching failures must not break live search responses.
  }
}

export async function searchYouTubeTracksWithCache(
  query: string,
  limit = 10,
): Promise<TrackSearchResult> {
  const safeLimit = Math.min(Math.max(1, limit), 20);
  const cached = await readCachedYouTubeTracks(query, safeLimit);
  if (cached.length >= Math.min(safeLimit, 5)) {
    return {
      tracks: cached.slice(0, safeLimit),
      source: 'youtube',
      cachedCount: cached.length,
    };
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    return {
      tracks: cached,
      source: 'youtube',
      cachedCount: cached.length,
    };
  }

  const searchParams = new URLSearchParams({
    part: 'id',
    type: 'video',
    videoCategoryId: '10',
    maxResults: String(safeLimit),
    q: query,
    key: apiKey,
  });

  const searchRes = await fetch(
    `https://www.googleapis.com/youtube/v3/search?${searchParams.toString()}`,
    { cache: 'no-store' },
  );

  if (!searchRes.ok) {
    if (cached.length > 0) {
      return { tracks: cached, source: 'youtube', cachedCount: cached.length };
    }
    throw new Error(`YouTube search failed with status ${searchRes.status}`);
  }

  const searchJson = (await searchRes.json()) as { items?: YouTubeSearchItem[] };
  const videoIds = (searchJson.items ?? [])
    .map((item) => item.id?.videoId)
    .filter((id): id is string => Boolean(id));

  if (videoIds.length === 0) {
    return { tracks: cached, source: 'youtube', cachedCount: cached.length };
  }

  const videosParams = new URLSearchParams({
    part: 'snippet,contentDetails',
    id: videoIds.join(','),
    key: apiKey,
  });

  const videosRes = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?${videosParams.toString()}`,
    { cache: 'no-store' },
  );

  if (!videosRes.ok) {
    throw new Error(`YouTube videos lookup failed with status ${videosRes.status}`);
  }

  const videosJson = (await videosRes.json()) as { items?: YouTubeVideoItem[] };
  const freshTracks = (videosJson.items ?? []).map(normalizeYouTubeVideo);

  await upsertTracksCache(freshTracks);

  return {
    tracks: freshTracks,
    source: 'youtube',
    cachedCount: 0,
  };
}
