import { normalizeCanonicalTitle } from '@/lib/queueEngine';
import type { Track } from '@/types/track';

export type PlaylistSortKey = 'added' | 'bpm_asc' | 'bpm_desc' | 'energy_desc' | 'artist_asc';

export function sortPlaylistTracks(tracks: Track[], sortKey: PlaylistSortKey): Track[] {
  if (sortKey === 'added' || tracks.length <= 1) {
    return [...tracks];
  }

  const copy = [...tracks];
  const validNum = (value: number | null): number | null =>
    typeof value === 'number' && Number.isFinite(value) ? value : null;

  if (sortKey === 'artist_asc') {
    return copy.sort(
      (a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title),
    );
  }

  if (sortKey === 'bpm_asc') {
    return copy.sort((a, b) => {
      const av = validNum(a.bpm);
      const bv = validNum(b.bpm);
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return av - bv;
    });
  }

  if (sortKey === 'bpm_desc') {
    return copy.sort((a, b) => {
      const av = validNum(a.bpm);
      const bv = validNum(b.bpm);
      if (av === null && bv === null) return 0;
      if (av === null) return 1;
      if (bv === null) return -1;
      return bv - av;
    });
  }

  return copy.sort((a, b) => {
    const av = validNum(a.energy);
    const bv = validNum(b.energy);
    if (av === null && bv === null) return 0;
    if (av === null) return 1;
    if (bv === null) return -1;
    return bv - av;
  });
}

export function mergePlaylistsDeduplicated(primary: Track[], secondary: Track[]): Track[] {
  const seenIds = new Set<string>();
  const seenCanonical = new Set<string>();
  const merged: Track[] = [];

  for (const track of [...primary, ...secondary]) {
    if (!track.id || seenIds.has(track.id)) {
      continue;
    }
    const canonical = `${track.artist.trim().toLowerCase()}::${normalizeCanonicalTitle(track.title)}`;
    if (canonical.endsWith('::') ? false : seenCanonical.has(canonical)) {
      continue;
    }
    seenIds.add(track.id);
    seenCanonical.add(canonical);
    merged.push(track);
  }

  return merged.slice(0, 200);
}

export function generateUniquePlaylistName(baseName: string, existingNames: string[]): string {
  const cleaned = baseName.trim().slice(0, 50) || 'My Playlist';
  const existing = new Set(existingNames.map((name) => name.toLowerCase()));
  if (!existing.has(cleaned.toLowerCase())) {
    return cleaned;
  }
  for (let suffix = 2; suffix <= 99; suffix += 1) {
    const candidate = `${cleaned} (${suffix})`;
    if (!existing.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return `${cleaned} (${Date.now().toString().slice(-4)})`;
}

export function isValidMixtapeSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{4,48}$/.test(slug);
}
