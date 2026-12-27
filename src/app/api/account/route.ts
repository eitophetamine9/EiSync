import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';

interface CountRow {
  count: number;
}

interface ProviderRow {
  providerId: string;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }
  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      user,
      providers: [],
      summary: {
        savedTracks: 0,
        crates: 0,
        historyEntries: 0,
        cuePoints: 0,
        vibePresets: 0,
        mixtapes: 0,
      },
    });
  }

  try {
    const [providers, savedTracks, crates, history, cues, presets, mixtapes] = await Promise.all([
      queryDb<ProviderRow>(
        `SELECT DISTINCT "providerId" FROM public."account" WHERE "userId" = $1`,
        [user.id],
      ),
      queryDb<CountRow>(
        `SELECT COUNT(*)::int AS count FROM public.user_saved_playlist WHERE user_id = $1`,
        [user.id],
      ),
      queryDb<CountRow>(
        `SELECT COUNT(DISTINCT playlist_name)::int AS count FROM public.user_saved_playlist WHERE user_id = $1`,
        [user.id],
      ),
      queryDb<CountRow>(
        `SELECT COUNT(*)::int AS count FROM public.user_listening_history WHERE user_id = $1`,
        [user.id],
      ).catch(() => [{ count: 0 }]),
      queryDb<CountRow>(
        `SELECT COUNT(*)::int AS count FROM public.user_track_cues WHERE user_id = $1`,
        [user.id],
      ).catch(() => [{ count: 0 }]),
      queryDb<CountRow>(
        `SELECT COUNT(*)::int AS count FROM public.vibe_presets WHERE user_id = $1`,
        [user.id],
      ).catch(() => [{ count: 0 }]),
      queryDb<CountRow>(
        `SELECT COUNT(*)::int AS count
         FROM public.shared_mixtapes
         WHERE owner_user_id = $1 OR (owner_user_id IS NULL AND creator_email = $2)`,
        [user.id, user.email],
      ).catch(() => [{ count: 0 }]),
    ]);

    return NextResponse.json(
      {
        user,
        providers: providers.map((row) => row.providerId),
        summary: {
          savedTracks: savedTracks[0]?.count ?? 0,
          crates: crates[0]?.count ?? 0,
          historyEntries: history[0]?.count ?? 0,
          cuePoints: cues[0]?.count ?? 0,
          vibePresets: presets[0]?.count ?? 0,
          mixtapes: mixtapes[0]?.count ?? 0,
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, private',
        },
      },
    );
  } catch {
    return NextResponse.json({ error: 'Could not load account summary.' }, { status: 500 });
  }
}
