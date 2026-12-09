import {
  findCachedYouTubeMatchByTitleArtist,
  readSearchCache,
  writeSearchCache,
} from '@/lib/providers/youtubeProvider';
import type { RecommendedTrackSeed } from '@/types/queue';
import type { Track } from '@/types/track';

export interface ItunesSearchItem {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  trackTimeMillis?: number;
  artworkUrl100?: string;
}

export interface DeezerSearchItem {
  id?: number;
  title?: string;
  duration?: number;
  artist?: { name?: string };
  album?: { cover_big?: string; cover_medium?: string };
}

export function cleanDiscoveryQuery(rawQuery: string): string {
  return rawQuery
    .replace(/\b(official\s+audio|official\s+video|lyric\s+video|music\s+video|topic|full\s+song|songs)\b/gi, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 120);
}

export function deduplicateTracksById(tracks: Track[]): Track[] {
  const seen = new Set<string>();
  const unique: Track[] = [];
  for (const track of tracks) {
    if (!track.id || seen.has(track.id)) {
      continue;
    }
    seen.add(track.id);
    unique.push(track);
  }
  return unique;
}

export function normalizeItunesTrack(item: ItunesSearchItem): Track | null {
  if (!item.trackId || !item.trackName || !item.artistName) {
    return null;
  }
  const sourceId = `pending:itunes:${item.trackId}`;
  const artwork = item.artworkUrl100
    ? item.artworkUrl100.replace('100x100bb', '512x512bb')
    : null;

  return {
    id: `youtube:${sourceId}`,
    title: item.trackName.trim(),
    artist: item.artistName.trim(),
    durationMs:
      typeof item.trackTimeMillis === 'number' && item.trackTimeMillis > 0
        ? item.trackTimeMillis
        : 210_000,
    artworkUrl: artwork,
    source: 'youtube',
    sourceId,
    youtubeVideoId: null,
    isrc: null,
    moodTags: [],
    energy: null,
    bpm: null,
  };
}

export function normalizeDeezerTrack(item: DeezerSearchItem): Track | null {
  if (!item.id || !item.title || !item.artist?.name) {
    return null;
  }
  const sourceId = `pending:deezer:${item.id}`;
  const artwork = item.album?.cover_big ?? item.album?.cover_medium ?? null;

  return {
    id: `youtube:${sourceId}`,
    title: item.title.trim(),
    artist: item.artist.name.trim(),
    durationMs:
      typeof item.duration === 'number' && item.duration > 0 ? item.duration * 1000 : 210_000,
    artworkUrl: artwork,
    source: 'youtube',
    sourceId,
    youtubeVideoId: null,
    isrc: null,
    moodTags: [],
    energy: null,
    bpm: null,
  };
}

function trackDedupeKey(track: Track): string {
  const title = track.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32);
  const artist = track.artist.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 24);
  return `${artist}::${title}`;
}

export async function discoverTracksFree(query: string, limit = 12): Promise<Track[]> {
  const cleaned = cleanDiscoveryQuery(query);
  if (!cleaned) {
    return [];
  }

  const safeLimit = Math.min(Math.max(1, limit), 20);
  const cached = await readSearchCache('discover', cleaned);
  if (cached.length >= Math.min(safeLimit, 5)) {
    return cached.slice(0, safeLimit);
  }

  const perSource = Math.min(10, safeLimit);
  const itunesUrl = `https://itunes.apple.com/search?media=music&entity=song&limit=${perSource}&term=${encodeURIComponent(cleaned)}`;
  const deezerUrl = `https://api.deezer.com/search?limit=${perSource}&q=${encodeURIComponent(cleaned)}`;

  const [itunesResult, deezerResult] = await Promise.all([
    fetch(itunesUrl, { signal: AbortSignal.timeout(3500), cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          return [] as Track[];
        }
        const json = (await res.json()) as { results?: ItunesSearchItem[] };
        return (json.results ?? [])
          .map(normalizeItunesTrack)
          .filter((item): item is Track => item !== null);
      })
      .catch(() => [] as Track[]),
    fetch(deezerUrl, { signal: AbortSignal.timeout(3500), cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) {
          return [] as Track[];
        }
        const json = (await res.json()) as { data?: DeezerSearchItem[] };
        return (json.data ?? [])
          .map(normalizeDeezerTrack)
          .filter((item): item is Track => item !== null);
      })
      .catch(() => [] as Track[]),
  ]);

  const seen = new Set<string>();
  const combined: Track[] = [];
  for (const track of [...deezerResult, ...itunesResult]) {
    const key = trackDedupeKey(track);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    combined.push(track);
    if (combined.length >= safeLimit) {
      break;
    }
  }

  const enriched = deduplicateTracksById(
    await Promise.all(
      combined.map(async (track) => {
        const cachedYt = await findCachedYouTubeMatchByTitleArtist(track.title, track.artist);
        if (!cachedYt) {
          return track;
        }
        return {
          ...track,
          id: cachedYt.id,
          sourceId: cachedYt.sourceId,
          youtubeVideoId: cachedYt.sourceId,
          artworkUrl: track.artworkUrl ?? cachedYt.artworkUrl,
        };
      }),
    ),
  );

  if (enriched.length > 0) {
    await writeSearchCache('discover', cleaned, enriched);
  }

  return enriched;
}

const DEFAULT_REJECT_TERMS = [
  'karaoke',
  'tribute to',
  'in the style of',
  'lullaby',
  'music box',
  '8-bit',
  'ringtone',
  'originally performed by',
] as const;

function tokenizeForMatch(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1 && token !== 'the' && token !== 'feat' && token !== 'ft');
}

export function isExcludedCatalogTrack(track: Track, excludeTerms: string[] = []): boolean {
  const haystack = `${track.title} ${track.artist}`.toLowerCase();
  for (const term of DEFAULT_REJECT_TERMS) {
    if (haystack.includes(term)) {
      return true;
    }
  }
  for (const term of excludeTerms) {
    const clean = term.trim().toLowerCase();
    if (clean.length > 1 && haystack.includes(clean)) {
      return true;
    }
  }
  return false;
}

export function isRelevantSeedMatch(
  candidate: Track,
  seed: RecommendedTrackSeed,
  excludeTerms: string[] = [],
): boolean {
  if (isExcludedCatalogTrack(candidate, excludeTerms)) {
    return false;
  }

  const candTitle = candidate.title.toLowerCase();
  const candArtist = candidate.artist.toLowerCase();
  const seedTitleTokens = tokenizeForMatch(seed.title);
  const seedArtistTokens = tokenizeForMatch(seed.artist);

  if (seedTitleTokens.length === 0 || seedArtistTokens.length === 0) {
    return false;
  }

  const titleHits = seedTitleTokens.filter((token) => candTitle.includes(token)).length;
  const artistHits = seedArtistTokens.filter(
    (token) => candArtist.includes(token) || candTitle.includes(token),
  ).length;

  const titleRatio = titleHits / seedTitleTokens.length;
  const artistRatio = artistHits / seedArtistTokens.length;

  return titleRatio >= 0.5 && artistRatio >= 0.5;
}

export async function resolveRecommendedTracks(
  seeds: RecommendedTrackSeed[],
  excludeTerms: string[] = [],
): Promise<Track[]> {
  if (seeds.length === 0) {
    return [];
  }

  const trimmed = seeds
    .filter((seed) => seed.title.trim().length > 0 && seed.artist.trim().length > 0)
    .slice(0, 12);

  const batches = await Promise.all(
    trimmed.map((seed) => discoverTracksFree(`${seed.artist} ${seed.title}`, 4)),
  );

  const seen = new Set<string>();
  const resolved: Track[] = [];

  for (let idx = 0; idx < batches.length; idx += 1) {
    const batch = batches[idx] ?? [];
    const seed = trimmed[idx]!;
    const match = batch.find((candidate) => isRelevantSeedMatch(candidate, seed, excludeTerms));
    if (!match) {
      continue;
    }
    const key = trackDedupeKey(match);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    resolved.push({
      ...match,
      energy: match.energy ?? seed.estimatedEnergy ?? null,
      bpm: match.bpm ?? seed.estimatedBpm ?? null,
    });
  }

  return resolved;
}
