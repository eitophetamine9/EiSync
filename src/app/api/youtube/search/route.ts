import { NextResponse, type NextRequest } from 'next/server';
import { searchYouTubeTracksWithCache } from '@/lib/providers/youtubeProvider';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() ?? '';
  const limitParam = Number(searchParams.get('limit') ?? 10);
  const limit = Number.isFinite(limitParam) ? limitParam : 10;

  if (!query) {
    return NextResponse.json({ tracks: [], source: 'youtube', cachedCount: 0 });
  }

  try {
    const result = await searchYouTubeTracksWithCache(query, limit);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'YouTube search failed';
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
