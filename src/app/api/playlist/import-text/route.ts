import { checkBotId } from 'botid/server';
import { NextResponse, type NextRequest } from 'next/server';
import { checkRateLimit, getClientIpKey } from '@/lib/api/rateLimit';
import { apiError, parseJsonBody } from '@/lib/api/validation';
import { parseTracklistText } from '@/lib/playlistFormats';
import { resolveRecommendedTracks } from '@/lib/providers/discoverProvider';

interface ImportTextBody {
  text?: string;
}

export async function POST(request: NextRequest) {
  if (process.env.VERCEL === '1') {
    const { isBot } = await checkBotId();
    if (isBot) {
      return apiError('Access denied', 403);
    }
  }

  const rate = checkRateLimit(getClientIpKey(request, 'import-text'), 10, 60_000);
  if (!rate.allowed) {
    return apiError(
      `Rate limit reached. Retry in ${rate.retryAfterSeconds}s.`,
      429,
      rate.retryAfterSeconds,
    );
  }

  const body = await parseJsonBody<ImportTextBody>(request);
  if (!body) {
    return apiError('Invalid JSON request body.', 400);
  }

  const rawText = typeof body.text === 'string' ? body.text.slice(0, 6000) : '';
  const seeds = parseTracklistText(rawText, 12);
  if (seeds.length === 0) {
    return apiError('Paste lines formatted as "Artist - Title" (one per line).', 400);
  }

  try {
    const tracks = await resolveRecommendedTracks(seeds);
    return NextResponse.json({ tracks, parsedCount: seeds.length });
  } catch {
    return NextResponse.json({ tracks: [], parsedCount: seeds.length });
  }
}
