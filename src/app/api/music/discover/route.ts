import { NextResponse, type NextRequest } from 'next/server';
import {
  discoverTracksFree,
  isExcludedCatalogTrack,
  resolveRecommendedTracks,
} from '@/lib/providers/discoverProvider';
import type { RecommendedTrackSeed } from '@/types/queue';

interface DiscoverPostBody {
  recommendedTracks?: RecommendedTrackSeed[];
  searchQueries?: string[];
  excludeTerms?: string[];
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
    const tracks = (await discoverTracksFree(query, limit)).filter(
      (track) => !isExcludedCatalogTrack(track),
    );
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

  const seeds = Array.isArray(body.recommendedTracks) ? body.recommendedTracks.slice(0, 12) : [];
  const queries = Array.isArray(body.searchQueries)
    ? body.searchQueries.filter((q): q is string => typeof q === 'string').slice(0, 2)
    : [];
  const excludeTerms = Array.isArray(body.excludeTerms)
    ? body.excludeTerms.filter((t): t is string => typeof t === 'string').slice(0, 8)
    : [];

  try {
    const seedTracks = await resolveRecommendedTracks(seeds, excludeTerms);
    const seen = new Set(seedTracks.map((item) => item.id));
    const combined = [...seedTracks];

    if (combined.length < 5 && queries.length > 0) {
      const queryBatches = await Promise.all(queries.map((q) => discoverTracksFree(q, 5)));
      for (const batch of queryBatches) {
        for (const track of batch) {
          if (!seen.has(track.id) && !isExcludedCatalogTrack(track, excludeTerms)) {
            seen.add(track.id);
            combined.push(track);
          }
        }
      }
    }

    return NextResponse.json({ tracks: combined.slice(0, 16), source: 'discover' });
  } catch {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }
}
