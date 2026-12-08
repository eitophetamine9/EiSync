import { NextResponse } from 'next/server';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';

export async function GET() {
  const dbConfigured = isDatabaseConfigured();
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
    } catch {
      cachedTracks = 0;
      cachedSearches = 0;
    }
  }

  return NextResponse.json({
    ok: true,
    service: 'eisync',
    version: '1.3.0',
    database: dbConfigured ? 'connected' : 'unconfigured',
    cachedTracks,
    cachedSearches,
    timestamp: new Date().toISOString(),
  });
}
