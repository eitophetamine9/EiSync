import { NextResponse, type NextRequest } from 'next/server';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import { isValidMixtapeSlug } from '@/lib/playlistUtils';
import type { Track } from '@/types/track';

interface MixtapeRow {
  slug: string;
  title: string;
  tracks_json: Track[] | null;
  created_at: string;
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  if (!isValidMixtapeSlug(slug)) {
    return NextResponse.json({ error: 'Invalid mixtape link.' }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  try {
    const rows = await queryDb<MixtapeRow>(
      `SELECT slug, title, tracks_json, created_at
       FROM public.shared_mixtapes
       WHERE slug = $1
       LIMIT 1`,
      [slug],
    );
    const row = rows[0];
    if (!row) {
      return NextResponse.json({ error: 'Mixtape not found.' }, { status: 404 });
    }
    return NextResponse.json({
      slug: row.slug,
      title: row.title,
      tracks: Array.isArray(row.tracks_json) ? row.tracks_json : [],
      createdAt: row.created_at,
    });
  } catch {
    return NextResponse.json({ error: 'Could not load mixtape.' }, { status: 500 });
  }
}
