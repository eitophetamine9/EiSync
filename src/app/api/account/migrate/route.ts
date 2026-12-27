import { NextResponse, type NextRequest } from 'next/server';
import {
  normalizeGuestMigrationPayload,
  type GuestMigrationPayload,
} from '@/lib/account/guestMigration';
import { checkRateLimit, getClientIpKey } from '@/lib/api/rateLimit';
import { apiError, parseJsonBody } from '@/lib/api/validation';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(getClientIpKey(request, 'account:migrate'), 10, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Too many migration requests. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      rate.retryAfterSeconds,
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return apiError('Authentication required.', 401);
  }
  if (!isDatabaseConfigured()) {
    return apiError('Database unavailable.', 503);
  }

  const body = await parseJsonBody<GuestMigrationPayload>(request);
  if (!body) {
    return apiError('Invalid JSON request body.', 400);
  }

  const normalized = normalizeGuestMigrationPayload(body);
  let migratedTracks = 0;
  let migratedCues = 0;

  try {
    const playlistNames: string[] = [];
    const trackIds: string[] = [];
    const trackPayloads: string[] = [];

    for (const crate of normalized.crates) {
      for (const track of crate.tracks) {
        playlistNames.push(crate.name);
        trackIds.push(track.id);
        trackPayloads.push(JSON.stringify(track));
      }
    }

    if (trackIds.length > 0) {
      const insertedTracks = await queryDb<{ inserted: number }>(
        `INSERT INTO public.user_saved_playlist (user_id, playlist_name, track_id, track_json)
         SELECT $1, t.playlist_name, t.track_id, t.track_json::jsonb
         FROM UNNEST($2::text[], $3::text[], $4::text[]) AS t(playlist_name, track_id, track_json)
         ON CONFLICT (user_id, playlist_name, track_id) DO NOTHING
         RETURNING 1 AS inserted`,
        [user.id, playlistNames, trackIds, trackPayloads],
      );
      migratedTracks = insertedTracks.length;
    }

    if (normalized.cues.length > 0) {
      const cueIds = normalized.cues.map((c) => c.id);
      const cueTrackIds = normalized.cues.map((c) => c.trackId);
      const cuePositions = normalized.cues.map((c) => c.positionMs);
      const cueLabels = normalized.cues.map((c) => c.label);

      const insertedCues = await queryDb<{ inserted: number }>(
        `INSERT INTO public.user_track_cues (id, user_id, track_id, position_ms, label)
         SELECT c.id, $1, c.track_id, c.position_ms, c.label
         FROM UNNEST($2::text[], $3::text[], $4::int[], $5::text[]) AS c(id, track_id, position_ms, label)
         ON CONFLICT (id) DO NOTHING
         RETURNING 1 AS inserted`,
        [user.id, cueIds, cueTrackIds, cuePositions, cueLabels],
      ).catch(() => []);
      migratedCues = insertedCues.length;
    }

    return NextResponse.json(
      {
        migrated: true,
        cratesCount: normalized.crates.length,
        migratedTracks,
        migratedCues,
      },
      {
        headers: {
          'Cache-Control': 'no-store, private',
        },
      },
    );
  } catch {
    return apiError('Could not migrate local workspace data.', 500);
  }
}
