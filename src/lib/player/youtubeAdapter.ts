import type { PlaybackAdapter } from '@/types/player';
import type { Track } from '@/types/track';
import type { AdapterCallbacks } from './spotifyAdapter';

interface YTPlayerInstance {
  loadVideoById(videoId: string): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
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
  PlayerState?: {
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
  };
}

declare global {
  interface Window {
    YT?: YTGlobal;
    onYouTubeIframeAPIReady?: () => void;
  }
}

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
    script.onerror = () => reject(new Error('Failed to load YouTube IFrame API'));
    document.body.appendChild(script);
  });

  return ytApiPromise;
}

export class YouTubePlaybackAdapter implements PlaybackAdapter {
  readonly source = 'youtube' as const;
  private player: YTPlayerInstance | null = null;
  private readyPromise: Promise<YTPlayerInstance> | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private readonly getContainer: () => HTMLElement | null;
  private readonly callbacks: AdapterCallbacks;

  constructor(getContainer: () => HTMLElement | null, callbacks: AdapterCallbacks) {
    this.getContainer = getContainer;
    this.callbacks = callbacks;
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

        const created = new YT.Player(container, {
          width: '100%',
          height: '100%',
          videoId: initialVideoId,
          playerVars: {
            autoplay: 1,
            controls: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
          },
          events: {
            onReady: () => {
              clearTimeout(timeout);
              this.callbacks.onStatusChange('ready');
              resolve(created);
            },
            onStateChange: (event) => {
              if (event.data === 0) {
                this.callbacks.onTrackEnded();
              }
            },
            onError: (event) => {
              clearTimeout(timeout);
              this.callbacks.onStatusChange('error', `YouTube player error (${event.data})`);
            },
          },
        });
      });

      this.player = instance;
      this.startProgressPoll();
      return instance;
    })();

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
        const positionMs = Math.round(this.player.getCurrentTime() * 1000);
        const durationMs = Math.round(this.player.getDuration() * 1000);
        this.callbacks.onProgress(positionMs, durationMs);
      }
    }, 400);
  }

  async loadAndPlay(track: Track): Promise<void> {
    const hadPlayer = Boolean(this.player);
    const player = await this.ensurePlayer(track.sourceId);
    if (hadPlayer) {
      player.loadVideoById(track.sourceId);
      player.playVideo();
    }
  }

  async pause(): Promise<void> {
    this.player?.pauseVideo();
  }

  async resume(): Promise<void> {
    this.player?.playVideo();
  }

  async seek(positionMs: number): Promise<void> {
    this.player?.seekTo(Math.max(0, positionMs / 1000), true);
  }

  async setVolume(volume: number): Promise<void> {
    const percent = Math.round(Math.min(1, Math.max(0, volume)) * 100);
    this.player?.setVolume(percent);
  }

  destroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.player?.destroy();
    this.player = null;
    this.readyPromise = null;
  }
}
