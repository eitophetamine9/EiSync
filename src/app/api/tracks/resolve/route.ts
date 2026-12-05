import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import {
  findCachedYouTubeMatchByTitleArtist,
  searchYouTubeTracksWithCache,
} from '@/lib/providers/youtubeProvider';

interface ResolveBody {
  sourceId?: string;
  title?: string;
  artist?: string;
  excludeIds?: string[];
}

export async function POST(request: NextRequest) {
  let body: ResolveBody;
  try {
    body = (await request.json()) as ResolveBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const title = sanitizeTrackField(typeof body.title === 'string' ? body.title : '', 120);
  const artist = sanitizeTrackField(typeof body.artist === 'string' ? body.artist : '', 80);
  if (!title) {
    return NextResponse.json({ error: 'Track title is required.' }, { status: 400 });
  }

  const excluded = new Set(
    Array.isArray(body.excludeIds)
      ? body.excludeIds.filter((id): id is string => typeof id === 'string')
      : [],
  );

  try {
    const cachedMatch = await findCachedYouTubeMatchByTitleArtist(title, artist, excluded);
    if (cachedMatch) {
      return NextResponse.json({
        youtubeVideoId: cachedMatch.sourceId,
        track: cachedMatch,
      });
    }

    const query = artist ? `${artist} ${title} official audio` : `${title} official audio`;
    const result = await searchYouTubeTracksWithCache(query, 5);
    const match = result.tracks.find(
      (track) => track.embeddable !== false && !excluded.has(track.sourceId),
    );

    if (!match) {
      return NextResponse.json({ youtubeVideoId: null, track: null });
    }

    const spotifyId =
      typeof body.sourceId === 'string' ? sanitizeTrackField(body.sourceId, 120) : '';
    if (spotifyId && isDatabaseConfigured()) {
      await queryDb(
        `UPDATE public.tracks_cache
         SET youtube_video_id = $1
         WHERE source = 'spotify' AND source_id = $2`,
        [match.sourceId, spotifyId],
      ).catch(() => undefined);
    }

    return NextResponse.json({
      youtubeVideoId: match.sourceId,
      track: match,
    });
  } catch {
    return NextResponse.json({ youtubeVideoId: null, track: null });
  }
}
