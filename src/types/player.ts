import type { QueuedTrack } from './queue';
import type { Track, TrackSource } from './track';

export type ProviderConnectionStatus = 'disconnected' | 'ready' | 'error';

export type SleepTimerMode = 'off' | 'countdown' | 'end_of_track';

export type RepeatMode = 'off' | 'track' | 'queue';

export type CrossfadeProfile = 'off' | 'quick' | 'smooth' | 'club';

export interface PlaybackDiagnosticsSnapshot {
  activeSource: TrackSource | null;
  fallbackRecoveries: number;
  unembeddableCount: number;
  resolvedMatchesCount: number;
  lastError: string | null;
  lastRecoveryAtMs: number | null;
}

export type PlaybackRate = 0.75 | 0.85 | 1 | 1.15 | 1.25 | 1.5;

export interface AbLoopState {
  startMs: number | null;
  endMs: number | null;
}

export interface SleepTimerState {
  mode: SleepTimerMode;
  remainingSeconds: number;
  targetEndMs: number | null;
}

export interface QueueUndoSnapshot {
  queue: QueuedTrack[];
  reason: string;
  timestampMs: number;
}

export interface UnifiedPlayerState {
  currentTrack: Track | null;
  isPlaying: boolean;
  isAudioMuted: boolean;
  progressMs: number;
  durationMs: number;
  volume: number;
  queue: QueuedTrack[];
  history: Track[];
  activeSource: TrackSource | null;
  providerStatus: Record<TrackSource, ProviderConnectionStatus>;
  errorMessage: string | null;
  crossfadeSeconds?: number;
  radioAutoplay?: boolean;
  repeatMode?: RepeatMode;
  playbackRate?: PlaybackRate;
  abLoop?: AbLoopState;
  canUndoQueue?: boolean;
  lastUndoReason?: string | null;
}

export interface AdapterSyncSnapshot {
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  ended: boolean;
}

export interface PlaybackAdapter {
  readonly source: TrackSource;
  loadAndPlay(track: Track): Promise<void>;
  pause(): Promise<void>;
  resume(): Promise<void>;
  unmuteAndResume?(): Promise<void>;
  syncState?(): Promise<AdapterSyncSnapshot | null>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
  setPlaybackRate?(rate: number): Promise<void>;
  rampVolume?(targetPercent: number, durationMs: number): Promise<void>;
  destroy(): void;
}
