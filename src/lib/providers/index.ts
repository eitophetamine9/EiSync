import type { Track, TrackSearchResult, TrackSource } from '@/types/track';

export async function searchClientProviders(
  query: string,
  source: TrackSource | 'all' = 'all',
  limit = 10,
): Promise<TrackSearchResult> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { tracks: [], source, cachedCount: 0 };
  }

  const requests: Array<Promise<TrackSearchResult>> = [];
  const encodedQuery = encodeURIComponent(trimmed);

  if (source === 'spotify' || source === 'all') {
    requests.push(
      fetch(`/api/spotify/search?q=${encodedQuery}&limit=${limit}`)
        .then(async (res) => {
          if (!res.ok) {
            return { tracks: [], source: 'spotify' as const, cachedCount: 0 };
          }
          return (await res.json()) as TrackSearchResult;
        })
        .catch(() => ({ tracks: [], source: 'spotify' as const, cachedCount: 0 })),
    );
  }

  if (source === 'youtube' || source === 'all') {
    requests.push(
      fetch(`/api/youtube/search?q=${encodedQuery}&limit=${limit}`)
        .then(async (res) => {
          if (!res.ok) {
            return { tracks: [], source: 'youtube' as const, cachedCount: 0 };
          }
          return (await res.json()) as TrackSearchResult;
        })
        .catch(() => ({ tracks: [], source: 'youtube' as const, cachedCount: 0 })),
    );
  }

  const results = await Promise.all(requests);
  const seen = new Set<string>();
  const merged: Track[] = [];
  let cachedCount = 0;

  for (const result of results) {
    cachedCount += result.cachedCount;
    for (const track of result.tracks) {
      if (!seen.has(track.id)) {
        seen.add(track.id);
        merged.push(track);
      }
    }
  }

  return {
    tracks: merged,
    source,
    cachedCount,
  };
}
