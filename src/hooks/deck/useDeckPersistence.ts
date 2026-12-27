import type { CrossfadeProfile, PlaybackRate, RepeatMode } from '@/types/player';
import type { Track } from '@/types/track';

export const PLAYBACK_PREFS_STORAGE_KEY = 'eisync_playback_prefs_v1';

export interface PersistedPlaybackPrefs {
  volume: number;
  playbackRate: PlaybackRate;
  repeatMode: RepeatMode;
  crossfadeProfile: CrossfadeProfile;
}

export const DEFAULT_PLAYBACK_PREFS: PersistedPlaybackPrefs = {
  volume: 0.85,
  playbackRate: 1,
  repeatMode: 'off',
  crossfadeProfile: 'off',
};

const VALID_RATES = new Set<PlaybackRate>([0.75, 0.85, 1, 1.15, 1.25, 1.5]);
const VALID_REPEATS = new Set<RepeatMode>(['off', 'track', 'queue']);
const VALID_CROSSFADES = new Set<CrossfadeProfile>(['off', 'quick', 'smooth', 'club']);

export function parsePlaybackPrefs(raw: string | null): PersistedPlaybackPrefs {
  if (!raw) {
    return DEFAULT_PLAYBACK_PREFS;
  }
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedPlaybackPrefs>;
    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0, parsed.volume))
        : DEFAULT_PLAYBACK_PREFS.volume;
    const playbackRate =
      typeof parsed.playbackRate === 'number' &&
      VALID_RATES.has(parsed.playbackRate as PlaybackRate)
        ? (parsed.playbackRate as PlaybackRate)
        : DEFAULT_PLAYBACK_PREFS.playbackRate;
    const repeatMode =
      typeof parsed.repeatMode === 'string' && VALID_REPEATS.has(parsed.repeatMode as RepeatMode)
        ? (parsed.repeatMode as RepeatMode)
        : DEFAULT_PLAYBACK_PREFS.repeatMode;
    const crossfadeProfile =
      typeof parsed.crossfadeProfile === 'string' &&
      VALID_CROSSFADES.has(parsed.crossfadeProfile as CrossfadeProfile)
        ? (parsed.crossfadeProfile as CrossfadeProfile)
        : DEFAULT_PLAYBACK_PREFS.crossfadeProfile;

    return { volume, playbackRate, repeatMode, crossfadeProfile };
  } catch {
    return DEFAULT_PLAYBACK_PREFS;
  }
}

export function loadPlaybackPrefs(): PersistedPlaybackPrefs {
  if (typeof window === 'undefined') {
    return DEFAULT_PLAYBACK_PREFS;
  }
  try {
    return parsePlaybackPrefs(window.localStorage.getItem(PLAYBACK_PREFS_STORAGE_KEY));
  } catch {
    return DEFAULT_PLAYBACK_PREFS;
  }
}

export function savePlaybackPrefs(prefs: PersistedPlaybackPrefs): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(PLAYBACK_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    void 0;
  }
}

export function countLocalGuestTracks(playlists: Record<string, Track[]>): {
  crateCount: number;
  trackCount: number;
} {
  let crateCount = 0;
  let trackCount = 0;
  for (const list of Object.values(playlists)) {
    if (Array.isArray(list) && list.length > 0) {
      crateCount += 1;
      trackCount += list.length;
    }
  }
  return { crateCount, trackCount };
}
