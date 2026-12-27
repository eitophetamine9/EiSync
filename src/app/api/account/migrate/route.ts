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
    for (const crate of normalized.crates) {
      for (const track of crate.tracks) {
        await queryDb(
          `INSERT INTO public.user_saved_playlist (user_id, playlist_name, track_id, track_json)
           VALUES ($1, $2, $3, $4::jsonb)
           ON CONFLICT (user_id, playlist_name, track_id) DO NOTHING`,
          [user.id, crate.name, track.id, JSON.stringify(track)],
        );
        migratedTracks += 1;
      }
    }

    for (const cue of normalized.cues) {
      await queryDb(
        `INSERT INTO public.user_track_cues (id, user_id, track_id, position_ms, label)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (id) DO NOTHING`,
        [cue.id, user.id, cue.trackId, cue.positionMs, cue.label],
      ).catch(() => []);
      migratedCues += 1;
    }

    return NextResponse.json({
      migrated: true,
      cratesCount: normalized.crates.length,
      migratedTracks,
      migratedCues,
    });
  } catch {
    return apiError('Could not migrate local workspace data.', 500);
  }
}
