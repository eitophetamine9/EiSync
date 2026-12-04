import type { NextRequest } from 'next/server';
import {
  SPOTIFY_TOKEN_COOKIE,
  decryptSpotifySession,
  type SpotifyTokenSession,
} from '@/lib/auth/spotifyCookies';
import { buildCanonicalTrackId } from '@/lib/providers/types';
import type { Track } from '@/types/track';

const REFRESH_BUFFER_MS = 60_000;

interface SpotifyRefreshPayload {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

export interface SpotifyTrackRaw {
  id: string;
  name: string;
  duration_ms: number;
  artists: Array<{ name: string }>;
  album?: {
    images?: Array<{ url: string; width?: number }>;
  };
  external_ids?: {
    isrc?: string;
  };
}

export interface SpotifyAudioFeaturesRaw {
  id: string;
  energy?: number;
  tempo?: number;
}

export async function resolveValidSpotifySession(
  request: NextRequest,
): Promise<{ session: SpotifyTokenSession; refreshed: boolean } | null> {
  const cookieValue = request.cookies.get(SPOTIFY_TOKEN_COOKIE)?.value;
  if (!cookieValue) {
    return null;
  }

  const session = decryptSpotifySession(cookieValue);
  if (!session) {
    return null;
  }

  if (session.expiresAtMs - Date.now() > REFRESH_BUFFER_MS) {
    return { session, refreshed: false };
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return null;
  }

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: session.refreshToken,
  });

  const refreshRes = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
    cache: 'no-store',
  });

  if (!refreshRes.ok) {
    return null;
  }

  const payload = (await refreshRes.json()) as SpotifyRefreshPayload;
  return {
    session: {
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token ?? session.refreshToken,
      expiresAtMs: Date.now() + payload.expires_in * 1000,
    },
    refreshed: true,
  };
}

export function normalizeSpotifyTrack(
  raw: SpotifyTrackRaw,
  features?: SpotifyAudioFeaturesRaw | null,
): Track {
  const artistNames = raw.artists.map((artist) => artist.name).filter(Boolean).join(', ');
  const artworkUrl = raw.album?.images?.[0]?.url ?? null;
  const energy =
    typeof features?.energy === 'number' && features.energy >= 0 && features.energy <= 1
      ? Number(features.energy.toFixed(3))
      : null;
  const bpm =
    typeof features?.tempo === 'number' && features.tempo > 0
      ? Number(features.tempo.toFixed(1))
      : null;

  return {
    id: buildCanonicalTrackId('spotify', raw.id),
    title: raw.name,
    artist: artistNames || 'Unknown Artist',
    durationMs: raw.duration_ms,
    artworkUrl,
    source: 'spotify',
    sourceId: raw.id,
    isrc: raw.external_ids?.isrc ?? null,
    moodTags: [],
    energy,
    bpm,
  };
}

export async function searchSpotifyTracks(
  accessToken: string,
  query: string,
  limit = 12,
): Promise<Track[]> {
  const safeLimit = Math.min(Math.max(1, limit), 25);
  const searchParams = new URLSearchParams({
    q: query,
    type: 'track',
    limit: String(safeLimit),
  });

  const searchRes = await fetch(
    `https://api.spotify.com/v1/search?${searchParams.toString()}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: 'no-store',
    },
  );

  if (!searchRes.ok) {
    throw new Error(`Spotify search failed with status ${searchRes.status}`);
  }

  const searchJson = (await searchRes.json()) as {
    tracks?: { items?: SpotifyTrackRaw[] };
  };
  const items = searchJson.tracks?.items ?? [];
  if (items.length === 0) {
    return [];
  }

  const featureMap = new Map<string, SpotifyAudioFeaturesRaw>();
  const ids = items.map((item) => item.id).join(',');

  try {
    const featuresRes = await fetch(
      `https://api.spotify.com/v1/audio-features?ids=${encodeURIComponent(ids)}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: 'no-store',
      },
    );

    if (featuresRes.ok) {
      const featuresJson = (await featuresRes.json()) as {
        audio_features?: Array<SpotifyAudioFeaturesRaw | null>;
      };
      for (const entry of featuresJson.audio_features ?? []) {
        if (entry?.id) {
          featureMap.set(entry.id, entry);
        }
      }
    }
  } catch {
    // Audio features endpoint may be restricted on newer Spotify apps; metadata still normalizes.
  }

  return items.map((item) => normalizeSpotifyTrack(item, featureMap.get(item.id)));
}
