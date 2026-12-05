import { checkBotId } from 'botid/server';
import { NextResponse, type NextRequest } from 'next/server';
import { checkAiRateLimit } from '@/lib/ai/promptGuard';
import { discoverTracksFree } from '@/lib/providers/discoverProvider';
import { queryCachedTracksByMoodAndBpm } from '@/lib/providers/youtubeProvider';
import { CORE_MOOD_TAGS } from '@/types/track';

interface PrefetchBody {
  moods?: string[];
  bpmFloor?: number;
  bpmCeiling?: number;
  excludeIds?: string[];
  limit?: number;
}

export async function POST(request: NextRequest) {
  if (process.env.VERCEL === '1') {
    const { isBot } = await checkBotId();
    if (isBot) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }
  }

  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  const rate = checkAiRateLimit(`prefetch:${forwarded || realIp || 'local'}`, 12, 60_000);
  if (!rate.allowed) {
    return NextResponse.json({ tracks: [], source: 'cache' });
  }

  let body: PrefetchBody;
  try {
    body = (await request.json()) as PrefetchBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const validMoods = Array.isArray(body.moods)
    ? body.moods.filter((m) => (CORE_MOOD_TAGS as readonly string[]).includes(String(m)))
    : ['Focus'];

  const bpmFloor =
    typeof body.bpmFloor === 'number' && Number.isFinite(body.bpmFloor) ? body.bpmFloor : 75;
  const bpmCeiling =
    typeof body.bpmCeiling === 'number' && Number.isFinite(body.bpmCeiling) ? body.bpmCeiling : 145;
  const excludeIds = Array.isArray(body.excludeIds)
    ? body.excludeIds.filter((id): id is string => typeof id === 'string').slice(0, 60)
    : [];
  const limit = Math.min(Math.max(1, Number(body.limit ?? 6)), 10);

  const cached = await queryCachedTracksByMoodAndBpm(
    validMoods,
    bpmFloor,
    bpmCeiling,
    excludeIds,
    limit,
  );

  if (cached.length >= 3) {
    return NextResponse.json({ tracks: cached, source: 'cache' });
  }

  try {
    const query = `${validMoods.slice(0, 2).join(' ')}`.trim();
    const discovered = await discoverTracksFree(query, limit);
    const excluded = new Set(excludeIds);
    const merged = [...cached];
    const seen = new Set(cached.map((item) => item.id));

    for (const track of discovered) {
      if (!excluded.has(track.id) && !seen.has(track.id)) {
        seen.add(track.id);
        merged.push(track);
      }
    }

    return NextResponse.json({
      tracks: merged.slice(0, limit),
      source: merged.length > cached.length ? 'discover' : 'cache',
    });
  } catch {
    return NextResponse.json({ tracks: cached, source: 'cache' });
  }
}
