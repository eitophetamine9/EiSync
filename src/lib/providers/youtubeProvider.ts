import { createHash } from 'node:crypto';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import { buildCanonicalTrackId, parseIsoDurationToMs } from '@/lib/providers/types';
import type { Track, TrackSearchResult } from '@/types/track';

function buildQueryCacheKey(provider: 'youtube' | 'discover', query: string): string {
  const normalized = query.trim().toLowerCase().replace(/\s+/g, ' ');
  return createHash('sha256').update(`${provider}:${normalized}`).digest('hex');
}

export async function readSearchCache(
  provider: 'youtube' | 'discover',
  query: string,
): Promise<Track[]> {
  if (!isDatabaseConfigured() || !query.trim()) {
    return [];
  }
  try {
    const key = buildQueryCacheKey(provider, query);
    const rows = await queryDb<{ tracks_json: Track[] | null }>(
      `SELECT tracks_json
       FROM public.search_cache
       WHERE query_hash = $1 AND expires_at > now()
       LIMIT 1`,
      [key],
    );
    const list = rows[0]?.tracks_json;
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export async function writeSearchCache(
  provider: 'youtube' | 'discover',
  query: string,
  tracks: Track[],
): Promise<void> {
  if (!isDatabaseConfigured() || !query.trim() || tracks.length === 0) {
    return;
  }
  try {
    const key = buildQueryCacheKey(provider, query);
    const trimmed = query.trim().slice(0, 300);
    await queryDb(
      `INSERT INTO public.search_cache (query_hash, provider, query_text, tracks_json, cached_at, expires_at)
       VALUES ($1, $2, $3, $4::jsonb, now(), now() + INTERVAL '7 days')
       ON CONFLICT (query_hash)
       DO UPDATE SET
         tracks_json = EXCLUDED.tracks_json,
         cached_at = now(),
         expires_at = EXCLUDED.expires_at`,
      [key, provider, trimmed, JSON.stringify(tracks.slice(0, 20))],
    );
  } catch {
    return;
  }
}

export async function findCachedYouTubeMatchByTitleArtist(
  title: string,
  artist: string,
  excludedIds: ReadonlySet<string> = new Set(),
): Promise<Track | null> {
  if (!isDatabaseConfigured() || !title.trim()) {
    return null;
  }
  try {
    const titlePattern = `%${title.replace(/[%_]/g, '').trim().slice(0, 80)}%`;
    const artistPattern = `%${artist.replace(/[%_]/g, '').trim().slice(0, 60)}%`;
    const rows = await queryDb<CachedTrackRow>(
      `SELECT source, source_id, youtube_video_id, title, artist, duration_ms,
              artwork_url, isrc, mood_tags, energy, bpm
       FROM public.tracks_cache
       WHERE source = 'youtube'
         AND expires_at > now()
         AND title ILIKE $1
         AND ($2 = '%%' OR artist ILIKE $2 OR title ILIKE $2)
       ORDER BY cached_at DESC
       LIMIT 5`,
      [titlePattern, artistPattern],
    );
    for (const row of rows) {
      const mapped = mapCachedRowToTrack(row);
      if (!excludedIds.has(mapped.sourceId)) {
        return mapped;
      }
    }
    return null;
  } catch {
    return null;
  }
}

interface YouTubeSearchItem {
  id?: { videoId?: string };
}

export interface YouTubeVideoItem {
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
  status?: {
    embeddable?: boolean;
  };
}

interface CachedTrackRow {
  source: 'spotify' | 'youtube';
  source_id: string;
  youtube_video_id: string | null;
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
    youtubeVideoId: row.youtube_video_id,
    embeddable: true,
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
  const embeddable = video.status?.embeddable !== false;

  return {
    id: buildCanonicalTrackId('youtube', video.id),
    title,
    artist,
    durationMs,
    artworkUrl,
    source: 'youtube',
    sourceId: video.id,
    youtubeVideoId: video.id,
    embeddable,
    isrc: null,
    moodTags: [],
    energy: null,
    bpm: null,
  };
}

async function readCachedYouTubeTracks(query: string, limit: number): Promise<Track[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  try {
    const safePattern = `%${query.replace(/[%_]/g, '')}%`;
    const rows = await queryDb<CachedTrackRow>(
      `SELECT source, source_id, youtube_video_id, title, artist, duration_ms,
              artwork_url, isrc, mood_tags, energy, bpm
       FROM public.tracks_cache
       WHERE source = 'youtube'
         AND expires_at > now()
         AND (title ILIKE $1 OR artist ILIKE $1)
       LIMIT $2`,
      [safePattern, limit],
    );
    return rows.map(mapCachedRowToTrack);
  } catch {
    return [];
  }
}

export async function upsertTracksCache(tracks: Track[]): Promise<string[]> {
  if (tracks.length === 0 || !isDatabaseConfigured()) {
    return [];
  }

  const insertedIds: string[] = [];
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  try {
    for (const track of tracks) {
      const rows = await queryDb<{ id: string }>(
        `INSERT INTO public.tracks_cache (
          source, source_id, youtube_video_id, title, artist, duration_ms,
          artwork_url, isrc, mood_tags, energy, bpm, cached_at, expires_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, now(), $12)
        ON CONFLICT (source, source_id)
        DO UPDATE SET
          youtube_video_id = COALESCE(EXCLUDED.youtube_video_id, public.tracks_cache.youtube_video_id),
          title = EXCLUDED.title,
          artist = EXCLUDED.artist,
          duration_ms = GREATEST(EXCLUDED.duration_ms, public.tracks_cache.duration_ms),
          artwork_url = COALESCE(EXCLUDED.artwork_url, public.tracks_cache.artwork_url),
          isrc = COALESCE(EXCLUDED.isrc, public.tracks_cache.isrc),
          energy = COALESCE(EXCLUDED.energy, public.tracks_cache.energy),
          bpm = COALESCE(EXCLUDED.bpm, public.tracks_cache.bpm),
          cached_at = now(),
          expires_at = EXCLUDED.expires_at
        RETURNING id`,
        [
          track.source,
          track.sourceId,
          track.youtubeVideoId ?? (track.source === 'youtube' ? track.sourceId : null),
          track.title.slice(0, 500),
          track.artist.slice(0, 300),
          Math.max(0, Math.round(track.durationMs)),
          track.artworkUrl,
          track.isrc,
          track.moodTags,
          track.energy,
          track.bpm,
          expiresAt,
        ],
      );
      if (rows[0]?.id) {
        insertedIds.push(rows[0].id);
      }
    }
  } catch {
    return insertedIds;
  }

  return insertedIds;
}

export async function fetchYouTubeVideosByIds(
  videoIds: string[],
  accessToken?: string | null,
): Promise<Track[]> {
  if (videoIds.length === 0) {
    return [];
  }

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!accessToken && !apiKey) {
    return [];
  }

  const params = new URLSearchParams({
    part: 'snippet,contentDetails,status',
    id: videoIds.slice(0, 50).join(','),
  });
  if (!accessToken && apiKey) {
    params.set('key', apiKey);
  }

  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/videos?${params.toString()}`,
    {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      cache: 'no-store',
    },
  );

  if (!res.ok) {
    throw new Error(`YouTube videos lookup failed with status ${res.status}`);
  }

  const json = (await res.json()) as { items?: YouTubeVideoItem[] };
  return (json.items ?? [])
    .map(normalizeYouTubeVideo)
    .filter((track) => track.embeddable !== false);
}

export async function searchYouTubeTracksWithCache(
  query: string,
  limit = 10,
): Promise<TrackSearchResult> {
  const safeLimit = Math.min(Math.max(1, limit), 20);
  const queryCached = await readSearchCache('youtube', query);
  if (queryCached.length >= Math.min(safeLimit, 4)) {
    return {
      tracks: queryCached.slice(0, safeLimit),
      source: 'youtube',
      cachedCount: queryCached.length,
    };
  }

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
    videoEmbeddable: 'true',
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

  const freshTracks = await fetchYouTubeVideosByIds(videoIds);
  await Promise.all([
    upsertTracksCache(freshTracks),
    writeSearchCache('youtube', query, freshTracks),
  ]);

  return {
    tracks: freshTracks,
    source: 'youtube',
    cachedCount: 0,
  };
}

export async function queryCachedTracksByMoodAndBpm(
  moods: string[],
  minBpm: number,
  maxBpm: number,
  excludeTrackIds: string[] = [],
  limit = 6,
): Promise<Track[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }

  const safeLimit = Math.min(Math.max(1, limit), 15);
  try {
    const rows = await queryDb<CachedTrackRow>(
      `SELECT source, source_id, youtube_video_id, title, artist, duration_ms,
              artwork_url, isrc, mood_tags, energy, bpm
       FROM public.tracks_cache
       WHERE source = 'youtube'
         AND expires_at > now()
         AND ($1::text[] = '{}' OR mood_tags && $1::text[])
         AND (bpm IS NULL OR (bpm >= $2 AND bpm <= $3))
       ORDER BY cached_at DESC
       LIMIT $4`,
      [moods, Math.round(minBpm), Math.round(maxBpm), safeLimit * 2],
    );

    const excluded = new Set(excludeTrackIds);
    return rows
      .map(mapCachedRowToTrack)
      .filter((track) => !excluded.has(track.id))
      .slice(0, safeLimit);
  } catch {
    return [];
  }
}
