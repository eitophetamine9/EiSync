import type { AbLoopState, CrossfadeProfile } from '@/types/player';

export type PlaybackErrorCategory =
  | 'embed_restricted'
  | 'not_found'
  | 'invalid_param'
  | 'network_or_player'
  | 'unknown';

export interface CrossfadeProfileConfig {
  id: CrossfadeProfile;
  label: string;
  seconds: number;
  description: string;
}

export const CROSSFADE_PROFILES: readonly CrossfadeProfileConfig[] = [
  { id: 'off', label: 'Off', seconds: 0, description: 'Hard cut at track end' },
  { id: 'quick', label: 'Quick Cut (2s)', seconds: 2, description: 'Tight 2-second blend' },
  { id: 'smooth', label: 'Smooth (5s)', seconds: 5, description: 'Balanced 5-second transition' },
  { id: 'club', label: 'Club Blend (8s)', seconds: 8, description: 'Extended 8-second mix' },
] as const;

export function getCrossfadeSeconds(profile: CrossfadeProfile): number {
  return CROSSFADE_PROFILES.find((item) => item.id === profile)?.seconds ?? 0;
}

export function inferCrossfadeProfile(seconds: number): CrossfadeProfile {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return 'off';
  }
  if (seconds <= 3) {
    return 'quick';
  }
  if (seconds <= 6) {
    return 'smooth';
  }
  return 'club';
}

export function classifyYouTubeErrorCode(code: number | null | undefined): PlaybackErrorCategory {
  if (code === 101 || code === 150) {
    return 'embed_restricted';
  }
  if (code === 100) {
    return 'not_found';
  }
  if (code === 2) {
    return 'invalid_param';
  }
  if (code === 5) {
    return 'network_or_player';
  }
  return 'unknown';
}

export function isRecoverableYouTubeError(message: string | null | undefined): boolean {
  if (!message) {
    return false;
  }
  const lower = message.toLowerCase();
  return (
    lower.includes('101') ||
    lower.includes('150') ||
    lower.includes('100') ||
    lower.includes('embed') ||
    lower.includes('unavailable') ||
    lower.includes('region')
  );
}

export function clampAbLoopBounds(loop: AbLoopState, durationMs: number): AbLoopState {
  if (durationMs <= 0) {
    return loop;
  }
  const safeDuration = Math.max(1000, Math.floor(durationMs));
  const startMs =
    loop.startMs !== null ? Math.min(Math.max(0, Math.floor(loop.startMs)), safeDuration - 500) : null;
  let endMs =
    loop.endMs !== null ? Math.min(Math.max(0, Math.floor(loop.endMs)), safeDuration) : null;

  if (startMs !== null && endMs !== null && endMs - startMs < 1000) {
    const expanded = Math.min(safeDuration, startMs + 1000);
    if (expanded - startMs < 1000) {
      return { startMs, endMs: null };
    }
    endMs = expanded;
  }

  return { startMs, endMs };
}
