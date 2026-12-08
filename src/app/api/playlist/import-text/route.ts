import { checkBotId } from 'botid/server';
import { NextResponse, type NextRequest } from 'next/server';
import { checkAiRateLimit } from '@/lib/ai/promptGuard';
import { parseTracklistText } from '@/lib/playlistFormats';
import { resolveRecommendedTracks } from '@/lib/providers/discoverProvider';

interface ImportTextBody {
  text?: string;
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
  const rate = checkAiRateLimit(`import-text:${forwarded || realIp || 'local'}`, 10, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Retry in ${rate.retryAfterSeconds}s.` },
      { status: 429 },
    );
  }

  let body: ImportTextBody;
  try {
    body = (await request.json()) as ImportTextBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const rawText = typeof body.text === 'string' ? body.text : '';
  const seeds = parseTracklistText(rawText, 12);
  if (seeds.length === 0) {
    return NextResponse.json(
      { error: 'Paste lines formatted as "Artist - Title" (one per line).' },
      { status: 400 },
    );
  }

  try {
    const tracks = await resolveRecommendedTracks(seeds);
    return NextResponse.json({ tracks, parsedCount: seeds.length });
  } catch {
    return NextResponse.json({ tracks: [], parsedCount: seeds.length });
  }
}
