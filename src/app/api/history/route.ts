import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { Track } from '@/types/track';

interface HistoryRow {
  track_json: Track | null;
  played_at: string;
}

export interface ListeningHistoryEntry {
  track: Track;
  playedAtMs: number;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ entries: [] });
  }

  try {
    const rows = await queryDb<HistoryRow>(
      `SELECT track_json, played_at
       FROM public.user_listening_history
       WHERE user_id = $1
       ORDER BY played_at DESC
       LIMIT 120`,
      [user.id],
    );
    const entries: ListeningHistoryEntry[] = rows
      .filter((row) => Boolean(row.track_json?.id && row.track_json?.title))
      .map((row) => ({
        track: row.track_json!,
        playedAtMs: Date.parse(row.played_at) || Date.now(),
      }));
    return NextResponse.json({ entries });
  } catch {
    return NextResponse.json({ entries: [] });
  }
}

export async function POST(request: NextRequest) {
  let body: { track?: Track };
  try {
    body = (await request.json()) as { track?: Track };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  const track = body.track;
  if (!track || typeof track.id !== 'string' || typeof track.title !== 'string') {
    return NextResponse.json({ error: 'Valid track payload is required.' }, { status: 400 });
  }

  const trackId = sanitizeTrackField(track.id, 160);
  if (!trackId) {
    return NextResponse.json({ error: 'Invalid track ID.' }, { status: 400 });
  }

  try {
    await queryDb(
      `INSERT INTO public.user_listening_history (user_id, track_id, track_json)
       VALUES ($1, $2, $3::jsonb)`,
      [user.id, trackId, JSON.stringify(track)],
    );
    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ deleted: false });
  }

  try {
    await queryDb(
      `DELETE FROM public.user_listening_history WHERE user_id = $1`,
      [user.id],
    );
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ deleted: false });
  }
}
