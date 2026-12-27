import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import type { Track, TrackSource } from '@/types/track';

const MIXTAPE_SLUG_REGEX = /^[a-z0-9][a-z0-9-]{4,48}$/;

export function isValidMixtapeSlug(slug: string): boolean {
  return MIXTAPE_SLUG_REGEX.test(slug.trim());
}

export function sanitizeArtworkUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 512) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeTrackPayload(raw: unknown): Track | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }

  const candidate = raw as Partial<Track>;
  const id = sanitizeTrackField(typeof candidate.id === 'string' ? candidate.id : '', 160);
  const title = sanitizeTrackField(typeof candidate.title === 'string' ? candidate.title : '', 140);
  const artist = sanitizeTrackField(typeof candidate.artist === 'string' ? candidate.artist : '', 100);

  if (!id || !title || !artist) {
    return null;
  }

  const source: TrackSource = candidate.source === 'spotify' ? 'spotify' : 'youtube';
  const sourceId =
    sanitizeTrackField(typeof candidate.sourceId === 'string' ? candidate.sourceId : '', 120) || id;

  const durationMs =
    typeof candidate.durationMs === 'number' &&
    Number.isFinite(candidate.durationMs) &&
    candidate.durationMs >= 0 &&
    candidate.durationMs <= 86_400_000
      ? Math.round(candidate.durationMs)
      : 0;

  const energy =
    typeof candidate.energy === 'number' && Number.isFinite(candidate.energy)
      ? Number(Math.min(1, Math.max(0, candidate.energy)).toFixed(2))
      : null;

  const bpm =
    typeof candidate.bpm === 'number' && Number.isFinite(candidate.bpm) && candidate.bpm > 0
      ? Math.round(Math.min(260, Math.max(30, candidate.bpm)))
      : null;

  const moodTags = Array.isArray(candidate.moodTags)
    ? Array.from(
        new Set(
          candidate.moodTags
            .filter((tag): tag is string => typeof tag === 'string')
            .map((tag) => sanitizeTrackField(tag, 32))
            .filter((tag) => tag.length > 0),
        ),
      ).slice(0, 6)
    : [];

  const youtubeVideoId =
    typeof candidate.youtubeVideoId === 'string'
      ? sanitizeTrackField(candidate.youtubeVideoId, 32) || null
      : null;
  const spotifySourceId =
    typeof candidate.spotifySourceId === 'string'
      ? sanitizeTrackField(candidate.spotifySourceId, 64) || null
      : null;
  const isrc =
    typeof candidate.isrc === 'string' ? sanitizeTrackField(candidate.isrc, 32) || null : null;

  return {
    id,
    title,
    artist,
    durationMs,
    artworkUrl: sanitizeArtworkUrl(candidate.artworkUrl),
    source,
    sourceId,
    youtubeVideoId,
    spotifySourceId,
    embeddable: typeof candidate.embeddable === 'boolean' ? candidate.embeddable : true,
    isrc,
    moodTags,
    energy,
    bpm,
  };
}

export function sanitizeTrackList(raw: unknown, maxCount = 100): Track[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const seen = new Set<string>();
  const result: Track[] = [];
  for (const item of raw) {
    if (result.length >= maxCount) {
      break;
    }
    const clean = sanitizeTrackPayload(item);
    if (!clean || seen.has(clean.id)) {
      continue;
    }
    seen.add(clean.id);
    result.push(clean);
  }
  return result;
}

export async function parseJsonBody<T>(request: NextRequest): Promise<T | null> {
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    return parsed as T;
  } catch {
    return null;
  }
}

export function apiError(
  message: string,
  status: number,
  retryAfterSeconds?: number,
): NextResponse {
  const headers: Record<string, string> = {};
  if (typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0) {
    headers['Retry-After'] = String(retryAfterSeconds);
  }
  return NextResponse.json({ error: message }, { status, headers });
}
