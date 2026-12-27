import { NextResponse, type NextRequest } from 'next/server';
import { buildAccountExportDocument } from '@/lib/account/guestMigration';
import { checkRateLimit, getClientIpKey } from '@/lib/api/rateLimit';
import { apiError } from '@/lib/api/validation';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { Track } from '@/types/track';

export async function GET(request: NextRequest) {
  const rate = checkRateLimit(getClientIpKey(request, 'account:export'), 6, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Too many export requests. Retry in ${rate.retryAfterSeconds}s.`,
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

  try {
    const [providers, playlistRows, historyRows, cueRows, presetRows, mixtapeRows] =
      await Promise.all([
        queryDb<{ providerId: string }>(
          `SELECT DISTINCT "providerId" FROM public."account" WHERE "userId" = $1`,
          [user.id],
        ),
        queryDb<{ playlist_name: string; track_json: Track }>(
          `SELECT COALESCE(playlist_name, 'My Playlist') AS playlist_name, track_json
           FROM public.user_saved_playlist
           WHERE user_id = $1
           ORDER BY added_at DESC`,
          [user.id],
        ),
        queryDb<{ track_id: string; track_json: Track; played_at: string }>(
          `SELECT track_id, track_json, played_at::text AS played_at
           FROM public.user_listening_history
           WHERE user_id = $1
           ORDER BY played_at DESC
           LIMIT 500`,
          [user.id],
        ).catch(() => []),
        queryDb<{ id: string; track_id: string; position_ms: number; label: string }>(
          `SELECT id, track_id, position_ms, label
           FROM public.user_track_cues
           WHERE user_id = $1
           ORDER BY created_at DESC`,
          [user.id],
        ).catch(() => []),
        queryDb<{
          id: string;
          name: string;
          mood_filters: string[];
          target_energy: number;
          bpm_min: number;
          bpm_max: number;
          arc_mode: string;
        }>(
          `SELECT id, name, mood_filters, target_energy, bpm_min, bpm_max, arc_mode
           FROM public.vibe_presets
           WHERE user_id = $1
           ORDER BY updated_at DESC`,
          [user.id],
        ).catch(() => []),
        queryDb<{ slug: string; title: string; created_at: string }>(
          `SELECT slug, title, created_at::text AS created_at
           FROM public.shared_mixtapes
           WHERE owner_user_id = $1 OR (owner_user_id IS NULL AND creator_email = $2)
           ORDER BY created_at DESC`,
          [user.id, user.email],
        ).catch(() =>
          queryDb<{ slug: string; title: string; created_at: string }>(
            `SELECT slug, title, created_at::text AS created_at
             FROM public.shared_mixtapes
             WHERE creator_email = $1
             ORDER BY created_at DESC`,
            [user.email],
          ).catch(() => []),
        ),
      ]);

    const crates: Record<string, Track[]> = {};
    for (const row of playlistRows) {
      if (!row.track_json) {
        continue;
      }
      if (!crates[row.playlist_name]) {
        crates[row.playlist_name] = [];
      }
      crates[row.playlist_name]!.push(row.track_json);
    }

    const payload = buildAccountExportDocument({
      user,
      providers: providers.map((row) => row.providerId),
      crates,
      history: historyRows,
      cues: cueRows,
      presets: presetRows,
      mixtapes: mixtapeRows,
    });

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="eisync-account-export-${new Date().toISOString().slice(0, 10)}.json"`,
        'Cache-Control': 'no-store, private',
      },
    });
  } catch {
    return apiError('Could not export account data.', 500);
  }
}
