import { NextResponse, type NextRequest } from 'next/server';
import { discoverTracksFree, resolveRecommendedTracks } from '@/lib/providers/discoverProvider';
import type { RecommendedTrackSeed } from '@/types/queue';

interface DiscoverPostBody {
  recommendedTracks?: RecommendedTrackSeed[];
  searchQueries?: string[];
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() ?? '';
  const limitParam = Number(searchParams.get('limit') ?? 12);
  const limit = Number.isFinite(limitParam) ? limitParam : 12;

  if (!query) {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }

  try {
    const tracks = await discoverTracksFree(query, limit);
    return NextResponse.json({ tracks, source: 'discover' });
  } catch {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }
}

export async function POST(request: NextRequest) {
  let body: DiscoverPostBody;
  try {
    body = (await request.json()) as DiscoverPostBody;
  } catch {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }

  const seeds = Array.isArray(body.recommendedTracks) ? body.recommendedTracks.slice(0, 8) : [];
  const queries = Array.isArray(body.searchQueries)
    ? body.searchQueries.filter((q): q is string => typeof q === 'string').slice(0, 2)
    : [];

  try {
    const [seedTracks, queryBatches] = await Promise.all([
      resolveRecommendedTracks(seeds),
      Promise.all(queries.map((q) => discoverTracksFree(q, 5))),
    ]);

    const seen = new Set<string>();
    const combined = [...seedTracks];
    for (const item of combined) {
      seen.add(item.id);
    }

    for (const batch of queryBatches) {
      for (const track of batch) {
        if (!seen.has(track.id)) {
          seen.add(track.id);
          combined.push(track);
        }
      }
    }

    return NextResponse.json({ tracks: combined.slice(0, 16), source: 'discover' });
  } catch {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }
}
