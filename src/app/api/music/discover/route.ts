import { NextResponse, type NextRequest } from 'next/server';
import { discoverTracksFree } from '@/lib/providers/discoverProvider';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q')?.trim() ?? '';
  const limitParam = Number(searchParams.get('limit') ?? 12);
  const limit = Number.isFinite(limitParam) ? limitParam : 12;

  if (!query) {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }

  try {
    const tracks = await discoverTracksFree(query, limit);
    return NextResponse.json({ tracks, source: 'discover' });
  } catch {
    return NextResponse.json({ tracks: [], source: 'discover' });
  }
}
