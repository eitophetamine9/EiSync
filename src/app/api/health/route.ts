import { NextResponse } from 'next/server';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';

export async function GET() {
  const dbConfigured = isDatabaseConfigured();
  let dbReachable = false;
  let cachedTracks = 0;
  let cachedSearches = 0;

  if (dbConfigured) {
    try {
      const [trackRows, searchRows] = await Promise.all([
        queryDb<{ count: string }>('SELECT COUNT(*)::text AS count FROM public.tracks_cache'),
        queryDb<{ count: string }>('SELECT COUNT(*)::text AS count FROM public.search_cache'),
      ]);
      cachedTracks = Number(trackRows[0]?.count ?? 0);
      cachedSearches = Number(searchRows[0]?.count ?? 0);
      dbReachable = true;
    } catch {
      cachedTracks = 0;
      cachedSearches = 0;
      dbReachable = false;
    }
  }

  const ok = !dbConfigured || dbReachable;

  return NextResponse.json(
    {
      ok,
      service: 'eisync',
      version: '1.5.0',
      database: !dbConfigured ? 'unconfigured' : dbReachable ? 'connected' : 'degraded',
      cachedTracks,
      cachedSearches,
      timestamp: new Date().toISOString(),
    },
    {
      status: ok ? 200 : 503,
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    },
  );
}
