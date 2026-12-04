import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentUser } from '@/lib/auth/session';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import type { TrackSource } from '@/types/track';

interface TagUpsertBody {
  source: TrackSource;
  sourceId: string;
  title?: string;
  artist?: string;
  durationMs?: number;
  artworkUrl?: string | null;
  moodTags: string[];
  energyOverride?: number | null;
  bpmOverride?: number | null;
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: 'Database not configured' }, { status: 503 });
  }

  const body = (await request.json()) as Partial<TagUpsertBody>;
  if (
    (body.source !== 'spotify' && body.source !== 'youtube') ||
    typeof body.sourceId !== 'string' ||
    !body.sourceId.trim() ||
    !Array.isArray(body.moodTags)
  ) {
    return NextResponse.json({ error: 'Invalid track tag payload' }, { status: 400 });
  }

  const cleanTags = body.moodTags
    .filter((tag): tag is string => typeof tag === 'string')
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0 && tag.length <= 40);

  const energyOverride =
    typeof body.energyOverride === 'number' &&
    body.energyOverride >= 0 &&
    body.energyOverride <= 1
      ? body.energyOverride
      : null;

  const bpmOverride =
    typeof body.bpmOverride === 'number' &&
    body.bpmOverride > 0 &&
    body.bpmOverride <= 350
      ? body.bpmOverride
      : null;

  const trackRows = await queryDb<{ id: string }>(
    `INSERT INTO public.tracks_cache (source, source_id, title, artist, duration_ms, artwork_url)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (source, source_id)
     DO UPDATE SET title = EXCLUDED.title
     RETURNING id`,
    [
      body.source,
      body.sourceId.trim(),
      (body.title ?? 'Untitled Track').slice(0, 500),
      (body.artist ?? 'Unknown Artist').slice(0, 300),
      Math.max(0, Math.round(body.durationMs ?? 0)),
      body.artworkUrl ?? null,
    ],
  );

  const trackId = trackRows[0]?.id;
  if (!trackId) {
    return NextResponse.json({ error: 'Failed to resolve track record' }, { status: 500 });
  }

  const tagRows = await queryDb<{
    id: string;
    mood_tags: string[];
    energy_override: number | null;
    bpm_override: number | null;
  }>(
    `INSERT INTO public.user_track_tags (user_id, track_id, mood_tags, energy_override, bpm_override)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, track_id)
     DO UPDATE SET
       mood_tags = EXCLUDED.mood_tags,
       energy_override = EXCLUDED.energy_override,
       bpm_override = EXCLUDED.bpm_override,
       updated_at = now()
     RETURNING id, mood_tags, energy_override, bpm_override`,
    [user.id, trackId, cleanTags, energyOverride, bpmOverride],
  );

  return NextResponse.json({ tag: tagRows[0] ?? null });
}
