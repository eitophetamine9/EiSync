import type { VibePreset } from '@/types/queue';
import type { Track } from '@/types/track';

export interface EiSyncBackupPayload {
  version: 1;
  exportedAt: string;
  playlists: Record<string, Track[]>;
  presets: VibePreset[];
  blockedArtists: string[];
}

export function serializeSessionBackup(data: {
  playlists: Record<string, Track[]>;
  presets: VibePreset[];
  blockedArtists: string[];
}): string {
  const payload: EiSyncBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    playlists: data.playlists,
    presets: data.presets.filter((preset) => !preset.isDefault),
    blockedArtists: data.blockedArtists,
  };
  return JSON.stringify(payload, null, 2);
}

function isValidTrack(value: unknown): value is Track {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<Track>;
  return (
    typeof candidate.id === 'string' &&
    candidate.id.length > 0 &&
    typeof candidate.title === 'string' &&
    candidate.title.length > 0 &&
    typeof candidate.artist === 'string' &&
    (candidate.source === 'youtube' || candidate.source === 'spotify') &&
    typeof candidate.sourceId === 'string' &&
    typeof candidate.durationMs === 'number'
  );
}

function isValidPreset(value: unknown): value is VibePreset {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<VibePreset>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    candidate.name.trim().length > 0 &&
    Array.isArray(candidate.moodFilters) &&
    typeof candidate.targetEnergy === 'number' &&
    typeof candidate.bpmMin === 'number' &&
    typeof candidate.bpmMax === 'number' &&
    (candidate.arcMode === 'steady' ||
      candidate.arcMode === 'ramp_up' ||
      candidate.arcMode === 'wind_down')
  );
}

export function parseSessionBackup(raw: string): EiSyncBackupPayload | null {
  if (!raw || raw.length > 2_000_000) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  if (record.version !== 1) {
    return null;
  }

  const playlists: Record<string, Track[]> = {};
  if (record.playlists && typeof record.playlists === 'object') {
    for (const [rawName, list] of Object.entries(record.playlists as Record<string, unknown>)) {
      const cleanedName = rawName.trim().slice(0, 60);
      if (!cleanedName || !Array.isArray(list)) {
        continue;
      }
      playlists[cleanedName] = list.filter(isValidTrack).slice(0, 200);
    }
  }

  const presets = Array.isArray(record.presets)
    ? record.presets.filter(isValidPreset).slice(0, 40)
    : [];

  const blockedArtists = Array.isArray(record.blockedArtists)
    ? Array.from(
        new Set(
          record.blockedArtists
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .map((item) => item.trim().slice(0, 120)),
        ),
      ).slice(0, 100)
    : [];

  return {
    version: 1,
    exportedAt:
      typeof record.exportedAt === 'string' ? record.exportedAt : new Date().toISOString(),
    playlists,
    presets,
    blockedArtists,
  };
}
