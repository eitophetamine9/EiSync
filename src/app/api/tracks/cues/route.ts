import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { checkRateLimit, getClientIpKey } from '@/lib/api/rateLimit';
import { apiError, parseJsonBody } from '@/lib/api/validation';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { TrackCuePoint } from '@/types/track';

interface CueRow {
  id: string;
  track_id: string;
  position_ms: number;
  label: string;
  created_at: string;
}

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ cues: [] });
  }

  const { searchParams } = new URL(request.url);
  const trackId = sanitizeTrackField(searchParams.get('trackId') ?? '', 160);

  try {
    const rows = trackId
      ? await queryDb<CueRow>(
          `SELECT id, track_id, position_ms, label, created_at
           FROM public.user_track_cues
           WHERE user_id = $1 AND track_id = $2
           ORDER BY position_ms ASC
           LIMIT 30`,
          [user.id, trackId],
        )
      : await queryDb<CueRow>(
          `SELECT id, track_id, position_ms, label, created_at
           FROM public.user_track_cues
           WHERE user_id = $1
           ORDER BY created_at DESC
           LIMIT 200`,
          [user.id],
        );

    const cues: TrackCuePoint[] = rows.map((row) => ({
      id: row.id,
      trackId: row.track_id,
      positionMs: row.position_ms,
      label: row.label,
      createdAtMs: Date.parse(row.created_at) || Date.now(),
    }));
    return NextResponse.json({ cues });
  } catch {
    return NextResponse.json({ cues: [] });
  }
}

export async function POST(request: NextRequest) {
  const rate = checkRateLimit(getClientIpKey(request, 'cues:post'), 40, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Too many cue updates. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      rate.retryAfterSeconds,
    );
  }

  const body = await parseJsonBody<Partial<TrackCuePoint>>(request);
  if (!body) {
    return apiError('Invalid JSON request body.', 400);
  }

  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  const id = sanitizeTrackField(body.id ?? '', 80);
  const trackId = sanitizeTrackField(body.trackId ?? '', 160);
  const label = sanitizeTrackField(body.label ?? '', 60) || 'Cue';
  const positionMs =
    typeof body.positionMs === 'number' && Number.isFinite(body.positionMs)
      ? Math.min(36_000_000, Math.max(0, Math.round(body.positionMs)))
      : -1;

  if (!id || !trackId || positionMs < 0) {
    return NextResponse.json({ error: 'Valid cue point fields are required.' }, { status: 400 });
  }

  try {
    await queryDb(
      `INSERT INTO public.user_track_cues (id, user_id, track_id, position_ms, label)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE
         SET position_ms = EXCLUDED.position_ms,
             label = EXCLUDED.label
         WHERE public.user_track_cues.user_id = EXCLUDED.user_id`,
      [id, user.id, trackId, positionMs, label],
    );
    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ deleted: false });
  }

  const { searchParams } = new URL(request.url);
  const id = sanitizeTrackField(searchParams.get('id') ?? '', 80);
  if (!id) {
    return NextResponse.json({ error: 'Cue id is required.' }, { status: 400 });
  }

  try {
    await queryDb(
      `DELETE FROM public.user_track_cues WHERE user_id = $1 AND id = $2`,
      [user.id, id],
    );
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ deleted: false });
  }
}
