import type { PlaybackAdapter } from '@/types/player';
import type { Track } from '@/types/track';
import { rampVolumeSteps } from './volumeRamp';

interface SpotifySdkPlayer {
  connect(): Promise<boolean>;
  disconnect(): void;
  addListener(event: string, cb: (payload: unknown) => void): boolean;
  pause(): Promise<void>;
  resume(): Promise<void>;
  seek(positionMs: number): Promise<void>;
  setVolume(volume: number): Promise<void>;
  getCurrentState(): Promise<{
    paused: boolean;
    position: number;
    duration: number;
    track_window?: {
      current_track?: { id?: string | null };
    };
  } | null>;
}

interface SpotifySdkGlobal {
  Player: new (options: {
    name: string;
    getOAuthToken: (cb: (token: string) => void) => void;
    volume?: number;
  }) => SpotifySdkPlayer;
}

declare global {
  interface Window {
    Spotify?: SpotifySdkGlobal;
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

export interface AdapterCallbacks {
  onProgress: (positionMs: number, durationMs: number) => void;
  onTrackEnded: () => void;
  onStatusChange: (status: 'ready' | 'disconnected' | 'error', message?: string) => void;
  onEmbedBlocked?: (videoId: string, code: number) => void;
  onStallTimeout?: (videoId: string) => void;
  onMuteStateChange?: (isMuted: boolean) => void;
}

let spotifySdkPromise: Promise<void> | null = null;

function loadSpotifySdk(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Spotify SDK requires a browser environment'));
  }
  if (window.Spotify) {
    return Promise.resolve();
  }
  if (spotifySdkPromise) {
    return spotifySdkPromise;
  }

  spotifySdkPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://sdk.scdn.co/spotify-player.js"]',
    );
    window.onSpotifyWebPlaybackSDKReady = () => resolve();
    if (existing) {
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://sdk.scdn.co/spotify-player.js';
    script.async = true;
    script.onerror = () => reject(new Error('Failed to load Spotify Web Playback SDK'));
    document.body.appendChild(script);
  });

  return spotifySdkPromise;
}

async function fetchAccessToken(): Promise<string> {
  const res = await fetch('/api/spotify/token', { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Spotify is not connected — connect Spotify or skip to a YouTube track');
  }
  const data = (await res.json()) as { accessToken?: string | null };
  if (!data.accessToken) {
    throw new Error('Spotify token unavailable — reconnect Spotify or skip to a YouTube track');
  }
  return data.accessToken;
}

export class SpotifyPlaybackAdapter implements PlaybackAdapter {
  readonly source = 'spotify' as const;
  private player: SpotifySdkPlayer | null = null;
  private deviceId: string | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private lastTrackUri: string | null = null;
  private endedNotifiedForTrack = false;
  private readonly callbacks: AdapterCallbacks;

  constructor(callbacks: AdapterCallbacks) {
    this.callbacks = callbacks;
  }

  private async ensurePlayer(): Promise<{ player: SpotifySdkPlayer; deviceId: string }> {
    if (this.player && this.deviceId) {
      return { player: this.player, deviceId: this.deviceId };
    }

    await loadSpotifySdk();
    const SpotifyGlobal = window.Spotify;
    if (!SpotifyGlobal) {
      throw new Error('Spotify Web Playback SDK unavailable in this browser');
    }

    const player = new SpotifyGlobal.Player({
      name: 'EiSync Mixing Console',
      getOAuthToken: (cb) => {
        void fetchAccessToken()
          .then(cb)
          .catch(() => {
            this.callbacks.onStatusChange(
              'disconnected',
              'Spotify session disconnected — reconnect or skip to YouTube',
            );
          });
      },
      volume: 0.85,
    });

    const readyDeviceId = await new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Spotify Web Playback device unavailable — timed out')),
        12_000,
      );

      player.addListener('ready', (payload) => {
        clearTimeout(timeout);
        const data = payload as { device_id?: string };
        if (data.device_id) {
          this.callbacks.onStatusChange('ready');
          resolve(data.device_id);
        } else {
          reject(new Error('Spotify device ID missing'));
        }
      });

      player.addListener('authentication_error', (payload) => {
        clearTimeout(timeout);
        const data = payload as { message?: string };
        this.callbacks.onStatusChange('error', data.message ?? 'Spotify auth error');
        reject(new Error(data.message ?? 'Spotify authentication error'));
      });

      player.addListener('account_error', () => {
        clearTimeout(timeout);
        this.callbacks.onStatusChange('error', 'Spotify Premium is required for Web Playback');
        reject(new Error('Spotify Premium is required for Web Playback'));
      });

      player.addListener('player_state_changed', (payload) => {
        const state = payload as {
          paused?: boolean;
          position?: number;
          duration?: number;
          track_window?: { current_track?: { id?: string } };
        } | null;

        if (!state) {
          return;
        }

        const position = state.position ?? 0;
        const duration = state.duration ?? 0;
        this.callbacks.onProgress(position, duration);

        if (
          state.paused &&
          position === 0 &&
          duration > 0 &&
          this.lastTrackUri &&
          !this.endedNotifiedForTrack
        ) {
          this.endedNotifiedForTrack = true;
          this.callbacks.onTrackEnded();
        }
      });

      void player.connect().then((connected) => {
        if (!connected) {
          clearTimeout(timeout);
          reject(new Error('Could not connect Spotify Web Playback device'));
        }
      });
    });

    this.player = player;
    this.deviceId = readyDeviceId;
    this.startProgressPoll();
    return { player, deviceId: readyDeviceId };
  }

  private startProgressPoll(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }
    this.pollTimer = setInterval(() => {
      if (!this.player) {
        return;
      }
      void this.player.getCurrentState().then((state) => {
        if (state && !state.paused) {
          this.callbacks.onProgress(state.position, state.duration);
        }
      });
    }, 500);
  }

  async loadAndPlay(track: Track): Promise<void> {
    const token = await fetchAccessToken();
    const { deviceId } = await this.ensurePlayer();
    const uri = `spotify:track:${track.sourceId}`;
    this.lastTrackUri = uri;
    this.endedNotifiedForTrack = false;

    const res = await fetch(
      `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(deviceId)}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uris: [uri] }),
      },
    );

    if (!res.ok) {
      throw new Error(
        res.status === 404
          ? 'No active Spotify Web Playback device found — skip to a YouTube track'
          : `Spotify playback failed (${res.status})`,
      );
    }
  }

  async pause(): Promise<void> {
    await this.player?.pause();
  }

  async resume(): Promise<void> {
    await this.player?.resume();
  }

  async seek(positionMs: number): Promise<void> {
    await this.player?.seek(Math.max(0, Math.round(positionMs)));
  }

  private lastVolumeNormalized = 0.85;

  async setVolume(volume: number): Promise<void> {
    const normalized = Math.min(1, Math.max(0, volume));
    this.lastVolumeNormalized = normalized;
    await this.player?.setVolume(normalized);
  }

  async setPlaybackRate(): Promise<void> {
    return;
  }

  async rampVolume(targetNormalized: number, durationMs: number): Promise<void> {
    const start = this.lastVolumeNormalized;
    this.lastVolumeNormalized = Math.min(1, Math.max(0, targetNormalized));
    await rampVolumeSteps(start, this.lastVolumeNormalized, durationMs, (val) =>
      this.player?.setVolume(val),
    );
  }

  destroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.player?.disconnect();
    this.player = null;
    this.deviceId = null;
  }
}
