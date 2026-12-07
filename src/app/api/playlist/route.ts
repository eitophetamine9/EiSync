import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { Track } from '@/types/track';

interface SavedPlaylistRow {
  track_json: Track | null;
}

interface SaveTrackBody {
  track?: Track;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ tracks: [] });
  }

  try {
    const rows = await queryDb<SavedPlaylistRow>(
      `SELECT track_json
       FROM public.user_saved_playlist
       WHERE user_id = $1
       ORDER BY added_at DESC
       LIMIT 200`,
      [user.id],
    );
    const tracks = rows
      .map((row) => row.track_json)
      .filter((item): item is Track => Boolean(item && item.id && item.title));
    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json({ tracks: [] });
  }
}

export async function POST(request: NextRequest) {
  let body: SaveTrackBody;
  try {
    body = (await request.json()) as SaveTrackBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  const rawTrack = body.track;
  if (!rawTrack || typeof rawTrack.id !== 'string' || typeof rawTrack.title !== 'string') {
    return NextResponse.json({ error: 'Valid track payload is required.' }, { status: 400 });
  }

  const trackId = sanitizeTrackField(rawTrack.id, 160);
  if (!trackId) {
    return NextResponse.json({ error: 'Invalid track ID.' }, { status: 400 });
  }

  try {
    await queryDb(
      `INSERT INTO public.user_saved_playlist (user_id, track_id, track_json)
       VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (user_id, track_id)
       DO UPDATE SET track_json = EXCLUDED.track_json, added_at = now()`,
      [user.id, trackId, JSON.stringify(rawTrack)],
    );
    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  const { searchParams } = new URL(request.url);
  const trackId = sanitizeTrackField(searchParams.get('trackId') ?? '', 160);
  if (!trackId) {
    return NextResponse.json({ error: 'trackId query param is required.' }, { status: 400 });
  }

  try {
    await queryDb(
      `DELETE FROM public.user_saved_playlist
       WHERE user_id = $1 AND track_id = $2`,
      [user.id, trackId],
    );
    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}
