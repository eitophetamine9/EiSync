import type { PlaybackAdapter } from '@/types/player';
import type { Track } from '@/types/track';
import type { AdapterCallbacks } from './spotifyAdapter';
import { rampVolumeSteps } from './volumeRamp';

const MAX_REASONABLE_DURATION_MS = 36_000_000;

function sanitizeTimingMs(rawMs: number): number {
  if (!Number.isFinite(rawMs) || rawMs <= 0 || rawMs > MAX_REASONABLE_DURATION_MS) {
    return 0;
  }
  return Math.round(rawMs);
}

interface YTPlayerInstance {
  loadVideoById(videoId: string): void;
  playVideo(): void;
  pauseVideo(): void;
  unMute(): void;
  mute(): void;
  isMuted(): boolean;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  setPlaybackRate?(suggestedRate: number): void;
  getVolume(): number;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  destroy(): void;
}

interface YTGlobal {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YTPlayerInstance;
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const STALL_TIMEOUT_MS = 5_000;
let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('YouTube IFrame API requires a browser environment'));
  }
  if (window.YT?.Player) {
    return Promise.resolve();
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://www.youtube.com/iframe_api"]',
    );
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      resolve();
    };
    if (existing) {
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      ytApiPromise = null;
      reject(new Error('Failed to load YouTube IFrame API'));
    };
    document.body.appendChild(script);
  });

  ytApiPromise.catch(() => {
    ytApiPromise = null;
  });

  return ytApiPromise;
}

export class YouTubePlaybackAdapter implements PlaybackAdapter {
  readonly source = 'youtube' as const;
  private player: YTPlayerInstance | null = null;
  private readyPromise: Promise<YTPlayerInstance> | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private stallTimer: ReturnType<typeof setTimeout> | null = null;
  private activeVideoId: string | null = null;
  private desiredVolumePercent = 85;
  private desiredPlaybackRate = 1;
  private readonly getContainer: () => HTMLElement | null;
  private readonly callbacks: AdapterCallbacks;

  constructor(getContainer: () => HTMLElement | null, callbacks: AdapterCallbacks) {
    this.getContainer = getContainer;
    this.callbacks = callbacks;
  }

  private clearStallTimer(): void {
    if (this.stallTimer) {
      clearTimeout(this.stallTimer);
      this.stallTimer = null;
    }
  }

  private armStallTimer(videoId: string): void {
    this.clearStallTimer();
    this.stallTimer = setTimeout(() => {
      if (this.activeVideoId !== videoId || !this.player) {
        return;
      }
      const state = this.player.getPlayerState();
      if (state === -1 || state === 3) {
        this.callbacks.onStallTimeout?.(videoId);
      }
    }, STALL_TIMEOUT_MS);
  }

  private syncUnmuteAndVolume(player: YTPlayerInstance): void {
    if (this.desiredVolumePercent > 0) {
      player.unMute();
    }
    player.setVolume(this.desiredVolumePercent);
    player.setPlaybackRate?.(this.desiredPlaybackRate);
    this.callbacks.onMuteStateChange?.(this.desiredVolumePercent > 0 && player.isMuted());
  }

  private async ensurePlayer(initialVideoId: string): Promise<YTPlayerInstance> {
    if (this.player) {
      return this.player;
    }
    if (this.readyPromise) {
      return this.readyPromise;
    }

    this.readyPromise = (async () => {
      await loadYouTubeIframeApi();
      const YT = window.YT;
      const container = this.getContainer();
      if (!YT?.Player || !container) {
        throw new Error('YouTube player container not mounted');
      }

      const instance = await new Promise<YTPlayerInstance>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error('YouTube player initialization timed out')),
          10_000,
        );

        let settled = false;
        const created = new YT.Player(container, {
          width: '100%',
          height: '100%',
          videoId: initialVideoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            enablejsapi: 1,
            modestbranding: 1,
            origin: window.location.origin,
            rel: 0,
            playsinline: 1,
          },
          events: {
            onReady: () => {
              clearTimeout(timeout);
              this.callbacks.onStatusChange('ready');
              this.syncUnmuteAndVolume(created);
              created.playVideo();
              if (!settled) {
                settled = true;
                resolve(created);
              }
            },
            onStateChange: (event) => {
              if (event.data === 1) {
                this.clearStallTimer();
                this.syncUnmuteAndVolume(created);
              } else if (event.data === 2) {
                this.clearStallTimer();
              } else if (event.data === 0) {
                this.clearStallTimer();
                this.callbacks.onTrackEnded();
              } else if ((event.data === -1 || event.data === 3) && this.activeVideoId) {
                this.armStallTimer(this.activeVideoId);
              }
            },
            onError: (event) => {
              clearTimeout(timeout);
              this.clearStallTimer();
              if (event.data === 150 || event.data === 101 || event.data === 100) {
                this.callbacks.onEmbedBlocked?.(this.activeVideoId ?? initialVideoId, event.data);
                if (!settled) {
                  settled = true;
                  resolve(created);
                }
                return;
              }
              this.callbacks.onStatusChange('error', `YouTube player error (${event.data})`);
              if (!settled) {
                settled = true;
                reject(new Error(`YouTube player error (${event.data})`));
              }
            },
          },
        });
      });

      this.player = instance;
      this.startProgressPoll();
      return instance;
    })().catch((err) => {
      this.readyPromise = null;
      throw err;
    });

    return this.readyPromise;
  }

  private startProgressPoll(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }
    this.pollTimer = setInterval(() => {
      if (!this.player) {
        return;
      }
      if (this.player.getPlayerState() === 1) {
        const positionMs = sanitizeTimingMs(this.player.getCurrentTime() * 1000);
        const durationMs = sanitizeTimingMs(this.player.getDuration() * 1000);
        this.callbacks.onProgress(positionMs, durationMs);
      }
    }, 400);
  }

  async loadAndPlay(track: Track): Promise<void> {
    this.activeVideoId = track.sourceId;
    if (this.player) {
      this.armStallTimer(track.sourceId);
      this.player.loadVideoById(track.sourceId);
      this.syncUnmuteAndVolume(this.player);
      this.player.playVideo();
      return;
    }

    const player = await this.ensurePlayer(track.sourceId);
    if (this.activeVideoId === track.sourceId) {
      this.armStallTimer(track.sourceId);
      this.syncUnmuteAndVolume(player);
      player.playVideo();
    }
  }

  async pause(): Promise<void> {
    this.clearStallTimer();
    this.player?.pauseVideo();
  }

  async resume(): Promise<void> {
    if (this.activeVideoId) {
      this.armStallTimer(this.activeVideoId);
    }
    if (this.player) {
      this.syncUnmuteAndVolume(this.player);
      this.player.playVideo();
    }
  }

  async unmuteAndResume(): Promise<void> {
    if (!this.player) {
      return;
    }
    this.player.unMute();
    this.player.setVolume(this.desiredVolumePercent);
    this.player.playVideo();
    this.callbacks.onMuteStateChange?.(this.player.isMuted());
  }

  async seek(positionMs: number): Promise<void> {
    this.player?.seekTo(Math.max(0, positionMs / 1000), true);
  }

  async syncState() {
    if (!this.player) {
      return null;
    }
    const state = this.player.getPlayerState();
    const positionMs = sanitizeTimingMs(this.player.getCurrentTime() * 1000);
    const durationMs = sanitizeTimingMs(this.player.getDuration() * 1000);
    return {
      isPlaying: state === 1,
      positionMs,
      durationMs,
      ended: state === 0,
    };
  }

  async setVolume(volume: number): Promise<void> {
    const percent = Math.round(Math.min(1, Math.max(0, volume)) * 100);
    this.desiredVolumePercent = percent;
    if (this.player) {
      if (percent > 0) {
        this.player.unMute();
      }
      this.player.setVolume(percent);
    }
  }

  async setPlaybackRate(rate: number): Promise<void> {
    const safe = Number.isFinite(rate) ? Math.min(2, Math.max(0.5, rate)) : 1;
    this.desiredPlaybackRate = safe;
    this.player?.setPlaybackRate?.(safe);
  }

  async rampVolume(targetNormalized: number, durationMs: number): Promise<void> {
    const current = (this.player?.getVolume() ?? this.desiredVolumePercent) / 100;
    await rampVolumeSteps(current, targetNormalized, durationMs, (val) => {
      const percent = Math.round(val * 100);
      if (this.player) {
        if (percent > 0) {
          this.player.unMute();
        }
        this.player.setVolume(percent);
      }
    });
  }

  destroy(): void {
    this.clearStallTimer();
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.player?.destroy();
    this.player = null;
    this.readyPromise = null;
    this.activeVideoId = null;
  }
}
