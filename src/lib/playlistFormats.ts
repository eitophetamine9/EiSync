import type { RecommendedTrackSeed } from '@/types/queue';
import type { Track } from '@/types/track';

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return /[",\n]/.test(escaped) ? `"${escaped}"` : escaped;
}

export function exportPlaylistToM3u(tracks: Track[], playlistName = 'EiSync Playlist'): string {
  const lines: string[] = ['#EXTM3U', `#PLAYLIST:${playlistName}`];
  for (const track of tracks) {
    const durationSec = Math.max(0, Math.round(track.durationMs / 1000));
    lines.push(`#EXTINF:${durationSec},${track.artist} - ${track.title}`);
    const url =
      track.source === 'youtube' && !track.sourceId.startsWith('pending:')
        ? `https://www.youtube.com/watch?v=${track.sourceId}`
        : track.source === 'spotify'
          ? `https://open.spotify.com/track/${track.sourceId}`
          : track.id;
    lines.push(url);
  }
  return `${lines.join('\n')}\n`;
}

export function exportPlaylistToCsv(tracks: Track[]): string {
  const header = 'Index,Title,Artist,Source,BPM,Energy,DurationSeconds';
  const rows = tracks.map((track, idx) =>
    [
      String(idx + 1),
      escapeCsvCell(track.title),
      escapeCsvCell(track.artist),
      track.source,
      track.bpm !== null ? String(Math.round(track.bpm)) : '',
      track.energy !== null ? track.energy.toFixed(2) : '',
      String(Math.round(track.durationMs / 1000)),
    ].join(','),
  );
  return [header, ...rows].join('\n');
}

export function parseTracklistText(raw: string, maxItems = 25): RecommendedTrackSeed[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*\d+[\.\)]\s*/, '').trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));

  const seeds: RecommendedTrackSeed[] = [];
  for (const line of lines) {
    if (seeds.length >= maxItems) {
      break;
    }
    const separatorMatch = line.match(/^(.+?)\s+(?:-|–|—|\|)\s+(.+)$/);
    if (separatorMatch) {
      const artist = separatorMatch[1]!.trim().slice(0, 80);
      const title = separatorMatch[2]!.trim().slice(0, 100);
      if (artist && title) {
        seeds.push({ artist, title });
      }
      continue;
    }
    const commaParts = line.split(',').map((part) => part.trim());
    if (commaParts.length >= 2 && commaParts[0] && commaParts[1]) {
      const firstIsNumber = /^\d+$/.test(commaParts[0]);
      const title = (firstIsNumber ? commaParts[1] : commaParts[0])?.slice(0, 100) ?? '';
      const artist = (firstIsNumber ? commaParts[2] : commaParts[1])?.slice(0, 80) ?? '';
      if (title && artist && title.toLowerCase() !== 'title') {
        seeds.push({ artist, title });
      }
    }
  }
  return seeds;
}
