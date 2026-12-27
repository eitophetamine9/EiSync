import { sanitizeTrackField } from '@/lib/ai/promptGuard';
import { sanitizeTrackList } from '@/lib/api/validation';
import type { Track, TrackCuePoint } from '@/types/track';

export interface GuestMigrationPayload {
  playlists?: Record<string, unknown>;
  cues?: Record<string, unknown>;
}

export interface NormalizedMigrationCrate {
  name: string;
  tracks: Track[];
}

export interface NormalizedMigrationCue {
  id: string;
  trackId: string;
  positionMs: number;
  label: string;
}

export interface NormalizedGuestMigration {
  crates: NormalizedMigrationCrate[];
  cues: NormalizedMigrationCue[];
  totalTracks: number;
  totalCues: number;
}

export interface AccountExportDocument {
  schemaVersion: 1;
  exportedAt: string;
  account: {
    id: string;
    email: string;
    name: string;
    providers: string[];
  };
  crates: Record<string, Track[]>;
  historyCount: number;
  history: unknown[];
  cues: unknown[];
  presets: unknown[];
  mixtapes: unknown[];
}

export function normalizeGuestMigrationPayload(
  raw: GuestMigrationPayload | null | undefined,
): NormalizedGuestMigration {
  const crates: NormalizedMigrationCrate[] = [];
  const seenCrateNames = new Set<string>();
  let totalTracks = 0;

  if (raw?.playlists && typeof raw.playlists === 'object') {
    for (const [rawName, rawTracks] of Object.entries(raw.playlists)) {
      if (crates.length >= 25) {
        break;
      }
      const name = sanitizeTrackField(rawName, 80) || 'My Playlist';
      const dedupeKey = name.toLowerCase();
      if (seenCrateNames.has(dedupeKey)) {
        continue;
      }
      const tracks = sanitizeTrackList(rawTracks, 120);
      if (tracks.length === 0) {
        continue;
      }
      seenCrateNames.add(dedupeKey);
      crates.push({ name, tracks });
      totalTracks += tracks.length;
    }
  }

  const cues: NormalizedMigrationCue[] = [];
  const seenCueIds = new Set<string>();
  if (raw?.cues && typeof raw.cues === 'object') {
    for (const [rawTrackId, rawList] of Object.entries(raw.cues)) {
      if (!Array.isArray(rawList)) {
        continue;
      }
      const fallbackTrackId = sanitizeTrackField(rawTrackId, 160);
      for (const entry of rawList) {
        if (cues.length >= 250) {
          break;
        }
        if (!entry || typeof entry !== 'object') {
          continue;
        }
        const cue = entry as Partial<TrackCuePoint>;
        const id = sanitizeTrackField(typeof cue.id === 'string' ? cue.id : '', 80);
        const trackId =
          sanitizeTrackField(typeof cue.trackId === 'string' ? cue.trackId : '', 160) ||
          fallbackTrackId;
        const label = sanitizeTrackField(typeof cue.label === 'string' ? cue.label : '', 60) || 'Cue';
        const positionMs =
          typeof cue.positionMs === 'number' &&
          Number.isFinite(cue.positionMs) &&
          cue.positionMs >= 0 &&
          cue.positionMs <= 36_000_000
            ? Math.round(cue.positionMs)
            : -1;

        if (!id || !trackId || positionMs < 0 || seenCueIds.has(id)) {
          continue;
        }
        seenCueIds.add(id);
        cues.push({ id, trackId, positionMs, label });
      }
    }
  }

  return {
    crates,
    cues,
    totalTracks,
    totalCues: cues.length,
  };
}

export function buildAccountExportDocument(params: {
  user: { id: string; email: string; name: string };
  providers: string[];
  crates: Record<string, Track[]>;
  history: unknown[];
  cues: unknown[];
  presets: unknown[];
  mixtapes: unknown[];
}): AccountExportDocument {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    account: {
      id: params.user.id,
      email: params.user.email,
      name: params.user.name,
      providers: Array.from(new Set(params.providers)),
    },
    crates: params.crates,
    historyCount: params.history.length,
    history: params.history,
    cues: params.cues,
    presets: params.presets,
    mixtapes: params.mixtapes,
  };
}
