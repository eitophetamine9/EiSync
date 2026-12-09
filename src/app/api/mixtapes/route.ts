import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { checkBotId } from 'botid/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { Track } from '@/types/track';

interface CreateMixtapeBody {
  title?: string;
  tracks?: Track[];
}

function buildSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || 'mix';
  const suffix = randomBytes(4).toString('hex');
  return `${base}-${suffix}`;
}

export async function POST(request: NextRequest) {
  if (process.env.VERCEL === '1') {
    const verification = await checkBotId();
    if (verification.isBot) {
      return NextResponse.json({ error: 'Access denied.' }, { status: 403 });
    }
  }

  let body: CreateMixtapeBody;
  try {
    body = (await request.json()) as CreateMixtapeBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database unavailable.' }, { status: 503 });
  }

  const title = sanitizeTrackField(body.title ?? '', 80) || 'EiSync Mixtape';
  const tracks = Array.isArray(body.tracks)
    ? body.tracks
        .filter(
          (item): item is Track =>
            Boolean(item) &&
            typeof item.id === 'string' &&
            typeof item.title === 'string' &&
            typeof item.artist === 'string',
        )
        .slice(0, 100)
    : [];

  if (tracks.length === 0) {
    return NextResponse.json({ error: 'At least one track is required to share a mixtape.' }, { status: 400 });
  }

  const user = await getCurrentUser();
  const slug = buildSlug(title);

  try {
    await queryDb(
      `INSERT INTO public.shared_mixtapes (slug, title, creator_email, tracks_json)
       VALUES ($1, $2, $3, $4::jsonb)`,
      [slug, title, user?.email ?? null, JSON.stringify(tracks)],
    );
    return NextResponse.json({ slug, url: `/mix/${slug}`, trackCount: tracks.length });
  } catch {
    return NextResponse.json({ error: 'Could not publish mixtape.' }, { status: 500 });
  }
}
