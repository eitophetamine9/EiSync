import { NextResponse, type NextRequest } from 'next/server';
import { sanitizeTrackField } from '@/lib/ai/promptGuard';

interface LrclibRecord {
  trackName?: string;
  artistName?: string;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

function cleanQueryPart(value: string): string {
  return value
    .replace(
      /\((official|lyric|audio|video|hd|4k|remaster|live|deluxe|radio edit|feat\.?|ft\.?)[^)]*\)/gi,
      ' ',
    )
    .replace(
      /\[(official|lyric|audio|video|hd|4k|remaster|live|deluxe|radio edit|feat\.?|ft\.?)[^\]]*\]/gi,
      ' ',
    )
    .replace(/\s*-\s*(remaster(ed)?(\s+\d{4})?|live.*|radio edit|single version|deluxe.*)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawTitle = sanitizeTrackField(searchParams.get('title') ?? '', 120);
  const rawArtist = sanitizeTrackField(searchParams.get('artist') ?? '', 80);

  const title = cleanQueryPart(rawTitle);
  const artist = cleanQueryPart(rawArtist);

  if (!title) {
    return NextResponse.json({
      plainLyrics: null,
      syncedLyrics: null,
      trackName: null,
      artistName: null,
    });
  }

  try {
    const query = artist ? `${artist} ${title}` : title;
    const res = await fetch(
      `https://lrclib.net/api/search?q=${encodeURIComponent(query)}`,
      {
        headers: { 'User-Agent': 'EiSync/1.0 (https://eisync.vercel.app)' },
        signal: AbortSignal.timeout(4500),
        cache: 'no-store',
      },
    );

    if (!res.ok) {
      return NextResponse.json({
        plainLyrics: null,
        syncedLyrics: null,
        trackName: null,
        artistName: null,
      });
    }

    const items = (await res.json()) as LrclibRecord[];
    const match =
      items.find((item) => Boolean(item.syncedLyrics?.trim())) ??
      items.find((item) => Boolean(item.plainLyrics?.trim())) ??
      items[0];

    return NextResponse.json({
      plainLyrics: match?.plainLyrics ?? null,
      syncedLyrics: match?.syncedLyrics ?? null,
      trackName: match?.trackName ?? null,
      artistName: match?.artistName ?? null,
    });
  } catch {
    return NextResponse.json({
      plainLyrics: null,
      syncedLyrics: null,
      trackName: null,
      artistName: null,
    });
  }
}
