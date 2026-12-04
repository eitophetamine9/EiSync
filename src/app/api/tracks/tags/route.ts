import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { createSupabaseServerClient, getAuthenticatedUser } from '@/lib/supabase/server';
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
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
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

  const admin = createSupabaseAdminClient();
  const { data: cachedTrack, error: cacheError } = await admin
    .from('tracks_cache')
    .upsert(
      {
        source: body.source,
        source_id: body.sourceId.trim(),
        title: (body.title ?? 'Untitled Track').slice(0, 500),
        artist: (body.artist ?? 'Unknown Artist').slice(0, 300),
        duration_ms: Math.max(0, Math.round(body.durationMs ?? 0)),
        artwork_url: body.artworkUrl ?? null,
      },
      { onConflict: 'source,source_id' },
    )
    .select('id')
    .single();

  if (cacheError || !cachedTrack) {
    return NextResponse.json({ error: 'Failed to resolve track record' }, { status: 500 });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('user_track_tags')
    .upsert(
      {
        user_id: user.id,
        track_id: cachedTrack.id,
        mood_tags: cleanTags,
        energy_override: energyOverride,
        bpm_override: bpmOverride,
      },
      { onConflict: 'user_id,track_id' },
    )
    .select('id, mood_tags, energy_override, bpm_override')
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tag: data });
}
