import { randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { checkBotId } from 'botid/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { checkRateLimit, getClientIpKey } from '@/lib/api/rateLimit';
import {
  apiError,
  isValidMixtapeSlug,
  parseJsonBody,
  sanitizeTrackList,
} from '@/lib/api/validation';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';

interface CreateMixtapeBody {
  title?: string;
  tracks?: unknown;
}

interface MixtapeSummaryRow {
  slug: string;
  title: string;
  track_count: number;
  created_at: string;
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

export async function GET() {
  const user = await getCurrentUser();
  if (!user || !isDatabaseConfigured()) {
    return NextResponse.json({ mixtapes: [] });
  }

  try {
    const rows = await queryDb<MixtapeSummaryRow>(
      `SELECT slug,
              title,
              COALESCE(jsonb_array_length(tracks_json), 0)::int AS track_count,
              created_at::text AS created_at
       FROM public.shared_mixtapes
       WHERE owner_user_id = $1 OR (owner_user_id IS NULL AND creator_email = $2)
       ORDER BY created_at DESC
       LIMIT 50`,
      [user.id, user.email],
    );
    return NextResponse.json({
      mixtapes: rows.map((row) => ({
        slug: row.slug,
        title: row.title,
        url: `/mix/${row.slug}`,
        trackCount: Number(row.track_count) || 0,
        createdAt: row.created_at,
      })),
    });
  } catch {
    try {
      const rows = await queryDb<MixtapeSummaryRow>(
        `SELECT slug,
                title,
                COALESCE(jsonb_array_length(tracks_json), 0)::int AS track_count,
                created_at::text AS created_at
         FROM public.shared_mixtapes
         WHERE creator_email = $1
         ORDER BY created_at DESC
         LIMIT 50`,
        [user.email],
      );
      return NextResponse.json({
        mixtapes: rows.map((row) => ({
          slug: row.slug,
          title: row.title,
          url: `/mix/${row.slug}`,
          trackCount: Number(row.track_count) || 0,
          createdAt: row.created_at,
        })),
      });
    } catch {
      return NextResponse.json({ mixtapes: [] });
    }
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError('Authentication required.', 401);
  }
  if (!isDatabaseConfigured()) {
    return apiError('Database unavailable.', 503);
  }

  const slug = new URL(request.url).searchParams.get('slug')?.trim() ?? '';
  if (!isValidMixtapeSlug(slug)) {
    return apiError('Valid mixtape slug is required.', 400);
  }

  try {
    const deleted = await queryDb<{ slug: string }>(
      `DELETE FROM public.shared_mixtapes
       WHERE slug = $1
         AND (owner_user_id = $2 OR (owner_user_id IS NULL AND creator_email = $3))
       RETURNING slug`,
      [slug, user.id, user.email],
    );
    if (deleted.length === 0) {
      return apiError('Mixtape not found or not owned by you.', 404);
    }
    return NextResponse.json({ deleted: true, slug });
  } catch {
    try {
      const deleted = await queryDb<{ slug: string }>(
        `DELETE FROM public.shared_mixtapes
         WHERE slug = $1 AND creator_email = $2
         RETURNING slug`,
        [slug, user.email],
      );
      if (deleted.length === 0) {
        return apiError('Mixtape not found or not owned by you.', 404);
      }
      return NextResponse.json({ deleted: true, slug });
    } catch {
      return apiError('Could not delete mixtape.', 500);
    }
  }
}

export async function POST(request: NextRequest) {
  if (process.env.VERCEL === '1') {
    const verification = await checkBotId();
    if (verification.isBot) {
      return apiError('Access denied.', 403);
    }
  }

  const rate = checkRateLimit(getClientIpKey(request, 'mixtapes:post'), 12, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Too many mixtape publishes. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      rate.retryAfterSeconds,
    );
  }

  const body = await parseJsonBody<CreateMixtapeBody>(request);
  if (!body) {
    return apiError('Invalid JSON request body.', 400);
  }

  if (!isDatabaseConfigured()) {
    return apiError('Database unavailable.', 503);
  }

  const title = sanitizeTrackField(typeof body.title === 'string' ? body.title : '', 80) || 'EiSync Mixtape';
  const tracks = sanitizeTrackList(body.tracks, 100);

  if (tracks.length === 0) {
    return apiError('At least one valid track is required to share a mixtape.', 400);
  }

  const user = await getCurrentUser();
  const slug = buildSlug(title);

  try {
    await queryDb(
      `INSERT INTO public.shared_mixtapes (slug, title, creator_email, owner_user_id, tracks_json)
       VALUES ($1, $2, $3, $4, $5::jsonb)`,
      [slug, title, user?.email ?? null, user?.id ?? null, JSON.stringify(tracks)],
    );
    return NextResponse.json({ slug, url: `/mix/${slug}`, trackCount: tracks.length });
  } catch {
    try {
      await queryDb(
        `INSERT INTO public.shared_mixtapes (slug, title, creator_email, tracks_json)
         VALUES ($1, $2, $3, $4::jsonb)`,
        [slug, title, user?.email ?? null, JSON.stringify(tracks)],
      );
      return NextResponse.json({ slug, url: `/mix/${slug}`, trackCount: tracks.length });
    } catch {
      return apiError('Could not publish mixtape.', 500);
    }
  }
}
