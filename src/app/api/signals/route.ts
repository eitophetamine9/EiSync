import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { BehaviorSignal, BehaviorSignalKind } from '@/types/queue';
import { CORE_MOOD_TAGS, type MoodTag } from '@/types/track';

const VALID_SIGNAL_KINDS = new Set<BehaviorSignalKind>([
  'liked',
  'disliked',
  'skipped_early',
  'completed',
  'replayed',
  'blocked_artist',
]);

interface SignalRow {
  track_id: string;
  artist: string;
  signal_kind: BehaviorSignalKind;
  energy: number | null;
  mood_tags: string[] | null;
  created_at: string;
}

interface PostSignalBody {
  trackId?: string;
  artist?: string;
  kind?: string;
  energy?: number | null;
  moodTags?: string[];
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ signals: [] });
  }

  try {
    const rows = await queryDb<SignalRow>(
      `SELECT track_id, artist, signal_kind, energy, mood_tags, created_at
       FROM public.user_track_signals
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [user.id],
    );

    const signals: BehaviorSignal[] = rows
      .reverse()
      .map((row) => ({
        trackId: row.track_id,
        artist: row.artist,
        kind: row.signal_kind,
        energy: typeof row.energy === 'number' ? row.energy : null,
        moodTags: Array.isArray(row.mood_tags) ? (row.mood_tags as MoodTag[]) : [],
        timestampMs: Date.parse(row.created_at) || Date.now(),
      }));

    return NextResponse.json({ signals });
  } catch {
    return NextResponse.json({ signals: [] });
  }
}

export async function POST(request: NextRequest) {
  let body: PostSignalBody;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return NextResponse.json({ error: 'JSON object body is required.' }, { status: 400 });
    }
    body = parsed as PostSignalBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ persisted: false });
  }

  const trackId = sanitizeTrackField(typeof body.trackId === 'string' ? body.trackId : '', 160);
  const artist = sanitizeTrackField(typeof body.artist === 'string' ? body.artist : '', 300);
  const kind = body.kind as BehaviorSignalKind;

  if (!trackId || !artist || !VALID_SIGNAL_KINDS.has(kind)) {
    return NextResponse.json({ error: 'Invalid signal payload.' }, { status: 400 });
  }

  const energy =
    typeof body.energy === 'number' && Number.isFinite(body.energy)
      ? Math.min(1, Math.max(0, body.energy))
      : null;

  const moodTags = Array.isArray(body.moodTags)
    ? body.moodTags.filter((tag) => (CORE_MOOD_TAGS as readonly string[]).includes(String(tag)))
    : [];

  try {
    await queryDb(
      `INSERT INTO public.user_track_signals (user_id, track_id, artist, signal_kind, energy, mood_tags)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [user.id, trackId, artist, kind, energy, moodTags],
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

  const artist = sanitizeTrackField(
    request.nextUrl.searchParams.get('artist') ?? '',
    300,
  );
  if (!artist) {
    return NextResponse.json({ error: 'Artist parameter is required.' }, { status: 400 });
  }

  try {
    await queryDb(
      `DELETE FROM public.user_track_signals
       WHERE user_id = $1 AND signal_kind = 'blocked_artist' AND LOWER(artist) = LOWER($2)`,
      [user.id, artist],
    );
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ deleted: false });
  }
}
