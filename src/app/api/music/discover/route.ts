import { NextResponse, type NextRequest } from 'next/server';
import { checkRateLimit, getClientIpKey } from '@/lib/api/rateLimit';
import { apiError, parseJsonBody } from '@/lib/api/validation';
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
  const rate = checkRateLimit(getClientIpKey(request, 'discover:get'), 40, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Discovery rate limit reached. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      rate.retryAfterSeconds,
    );
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim().slice(0, 120) ?? '';
  const limitParam = Number(searchParams.get('limit') ?? 12);
  const limit = Number.isFinite(limitParam) ? Math.min(25, Math.max(1, Math.round(limitParam))) : 12;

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
  const rate = checkRateLimit(getClientIpKey(request, 'discover:post'), 30, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Discovery rate limit reached. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      rate.retryAfterSeconds,
    );
  }

  const body = await parseJsonBody<DiscoverPostBody>(request);
  if (!body) {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }

  const seeds: RecommendedTrackSeed[] = Array.isArray(body.recommendedTracks)
    ? body.recommendedTracks
        .filter(
          (item): item is RecommendedTrackSeed =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.title === 'string' &&
            typeof item.artist === 'string' &&
            item.title.trim().length > 0 &&
            item.artist.trim().length > 0,
        )
        .map((item) => ({
          title: item.title.trim().slice(0, 120),
          artist: item.artist.trim().slice(0, 80),
          estimatedEnergy:
            typeof item.estimatedEnergy === 'number' && Number.isFinite(item.estimatedEnergy)
              ? item.estimatedEnergy
              : undefined,
          estimatedBpm:
            typeof item.estimatedBpm === 'number' && Number.isFinite(item.estimatedBpm)
              ? item.estimatedBpm
              : undefined,
        }))
        .slice(0, 12)
    : [];
  const queries = Array.isArray(body.searchQueries)
    ? body.searchQueries
        .filter((q): q is string => typeof q === 'string')
        .map((q) => q.trim().slice(0, 100))
        .filter((q) => q.length > 0)
        .slice(0, 2)
    : [];
  const excludeTerms = Array.isArray(body.excludeTerms)
    ? body.excludeTerms
        .filter((t): t is string => typeof t === 'string')
        .map((t) => t.trim().slice(0, 40))
        .filter((t) => t.length > 0)
        .slice(0, 8)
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
