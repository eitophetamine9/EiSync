import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { Track } from '@/types/track';

const DEFAULT_PLAYLIST_NAME = 'My Playlist';

interface SavedPlaylistRow {
  playlist_name: string | null;
  track_json: Track | null;
}

interface SaveTrackBody {
  track?: Track;
  playlistName?: string;
}

function cleanPlaylistName(raw: string | null | undefined): string {
  const cleaned = sanitizeTrackField(raw ?? '', 80);
  return cleaned.length > 0 ? cleaned : DEFAULT_PLAYLIST_NAME;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ playlists: {}, tracks: [] });
  }

  try {
    const rows = await queryDb<SavedPlaylistRow>(
      `SELECT COALESCE(playlist_name, 'My Playlist') AS playlist_name, track_json
       FROM public.user_saved_playlist
       WHERE user_id = $1
       ORDER BY added_at DESC
       LIMIT 400`,
      [user.id],
    );
    const playlists: Record<string, Track[]> = {};
    for (const row of rows) {
      const track = row.track_json;
      if (!track || !track.id || !track.title) {
        continue;
      }
      const name = cleanPlaylistName(row.playlist_name);
      if (!playlists[name]) {
        playlists[name] = [];
      }
      playlists[name]!.push(track);
    }
    return NextResponse.json({
      playlists,
      tracks: playlists[DEFAULT_PLAYLIST_NAME] ?? Object.values(playlists)[0] ?? [],
    });
  } catch {
    return NextResponse.json({ playlists: {}, tracks: [] });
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
  const playlistName = cleanPlaylistName(body.playlistName);
  if (!trackId) {
    return NextResponse.json({ error: 'Invalid track ID.' }, { status: 400 });
  }

  try {
    await queryDb(
      `INSERT INTO public.user_saved_playlist (user_id, playlist_name, track_id, track_json)
       VALUES ($1, $2, $3, $4::jsonb)
       ON CONFLICT (user_id, playlist_name, track_id)
       DO UPDATE SET track_json = EXCLUDED.track_json, added_at = now()`,
      [user.id, playlistName, trackId, JSON.stringify(rawTrack)],
    );
    return NextResponse.json({ persisted: true, playlistName });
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
  const playlistName = cleanPlaylistName(searchParams.get('playlistName'));
  if (!trackId) {
    return NextResponse.json({ error: 'trackId query param is required.' }, { status: 400 });
  }

  try {
    await queryDb(
      `DELETE FROM public.user_saved_playlist
       WHERE user_id = $1 AND playlist_name = $2 AND track_id = $3`,
      [user.id, playlistName, trackId],
    );
    return NextResponse.json({ persisted: true });
  } catch {
    return NextResponse.json({ persisted: false });
  }
}
