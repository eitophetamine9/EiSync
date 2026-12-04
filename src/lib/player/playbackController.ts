import type {
  PlaybackAdapter,
  ProviderConnectionStatus,
  UnifiedPlayerState,
} from '@/types/player';
import type { QueuedTrack } from '@/types/queue';
import type { Track, TrackSource } from '@/types/track';

type Listener = (state: UnifiedPlayerState) => void;

export const INITIAL_PLAYER_STATE: UnifiedPlayerState = {
  currentTrack: null,
  isPlaying: false,
  progressMs: 0,
  durationMs: 0,
  volume: 0.85,
  queue: [],
  history: [],
  activeSource: null,
  providerStatus: {
    spotify: 'disconnected',
    youtube: 'ready',
  },
  errorMessage: null,
};

/**
 * Coordinates unified playback state and seamless source handoffs between
 * Spotify Web Playback SDK and YouTube IFrame adapters.
 */
export class PlaybackController {
  private state: UnifiedPlayerState = { ...INITIAL_PLAYER_STATE };
  private readonly adapters = new Map<TrackSource, PlaybackAdapter>();
  private readonly listeners = new Set<Listener>();

  registerAdapter(adapter: PlaybackAdapter): void {
    this.adapters.set(adapter.source, adapter);
  }

  getState(): UnifiedPlayerState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(patch: Partial<UnifiedPlayerState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  setProviderStatus(source: TrackSource, status: ProviderConnectionStatus, errorMessage?: string): void {
    this.setState({
      providerStatus: {
        ...this.state.providerStatus,
        [source]: status,
      },
      errorMessage: errorMessage ?? (status === 'error' ? this.state.errorMessage : null),
    });
  }

  setQueue(queue: QueuedTrack[]): void {
    this.setState({ queue });
  }

  moveQueueItem(fromIndex: number, toIndex: number): void {
    const queue = [...this.state.queue];
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= queue.length ||
      toIndex >= queue.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const [moved] = queue.splice(fromIndex, 1);
    if (!moved) {
      return;
    }
    queue.splice(toIndex, 0, moved);
    this.setState({ queue });
  }

  updateProgress(progressMs: number, durationMs?: number): void {
    this.setState({
      progressMs: Math.max(0, progressMs),
      durationMs: durationMs && durationMs > 0 ? durationMs : this.state.durationMs,
    });
  }

  async playTrack(track: Track, options?: { pushCurrentToHistory?: boolean }): Promise<void> {
    const previousSource = this.state.activeSource;
    const previousTrack = this.state.currentTrack;

    if (previousSource && previousSource !== track.source) {
      const prevAdapter = this.adapters.get(previousSource);
      await prevAdapter?.pause().catch(() => undefined);
    }

    const nextHistory =
      options?.pushCurrentToHistory && previousTrack
        ? [...this.state.history, previousTrack].slice(-50)
        : this.state.history;

    this.setState({
      currentTrack: track,
      activeSource: track.source,
      isPlaying: true,
      progressMs: 0,
      durationMs: track.durationMs,
      history: nextHistory,
      errorMessage: null,
    });

    const adapter = this.adapters.get(track.source);
    if (!adapter) {
      this.setState({
        isPlaying: false,
        errorMessage: `${track.source} playback adapter is not registered`,
      });
      return;
    }

    try {
      await adapter.setVolume(this.state.volume);
      await adapter.loadAndPlay(track);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Playback start failed';
      this.setState({
        isPlaying: false,
        errorMessage: message,
      });
    }
  }

  async togglePlayPause(): Promise<void> {
    const { currentTrack, activeSource, isPlaying, queue } = this.state;

    if (!currentTrack || !activeSource) {
      const first = queue[0];
      if (first) {
        this.setState({ queue: queue.slice(1) });
        await this.playTrack(first.track);
      }
      return;
    }

    const adapter = this.adapters.get(activeSource);
    if (!adapter) {
      return;
    }

    if (isPlaying) {
      await adapter.pause();
      this.setState({ isPlaying: false });
    } else {
      await adapter.resume();
      this.setState({ isPlaying: true });
    }
  }

  async next(): Promise<void> {
    const [nextItem, ...restQueue] = this.state.queue;
    if (!nextItem) {
      if (this.state.activeSource) {
        await this.adapters.get(this.state.activeSource)?.pause().catch(() => undefined);
      }
      this.setState({ isPlaying: false });
      return;
    }

    this.setState({ queue: restQueue });
    await this.playTrack(nextItem.track, { pushCurrentToHistory: true });
  }

  async previous(): Promise<void> {
    if (this.state.progressMs > 4000 && this.state.currentTrack) {
      await this.seek(0);
      return;
    }

    const previousTrack = this.state.history[this.state.history.length - 1];
    if (!previousTrack) {
      await this.seek(0);
      return;
    }

    const updatedHistory = this.state.history.slice(0, -1);
    const restoredQueue = this.state.currentTrack
      ? [
          {
            track: this.state.currentTrack,
            score: 1,
            targetEnergyAtSlot: this.state.currentTrack.energy ?? 0.5,
            matchReasons: ['Returned from history'],
            matchSummary: 'Matched: Returned from history',
          },
          ...this.state.queue,
        ]
      : this.state.queue;

    this.setState({
      history: updatedHistory,
      queue: restoredQueue,
    });
    await this.playTrack(previousTrack);
  }

  async seek(positionMs: number): Promise<void> {
    const clamped = Math.max(0, Math.min(positionMs, this.state.durationMs || positionMs));
    this.setState({ progressMs: clamped });
    if (this.state.activeSource) {
      await this.adapters.get(this.state.activeSource)?.seek(clamped);
    }
  }

  async setVolume(volume: number): Promise<void> {
    const clamped = Math.min(1, Math.max(0, volume));
    this.setState({ volume: clamped });
    if (this.state.activeSource) {
      await this.adapters.get(this.state.activeSource)?.setVolume(clamped);
    }
  }

  destroy(): void {
    for (const adapter of this.adapters.values()) {
      adapter.destroy();
    }
    this.adapters.clear();
    this.listeners.clear();
  }
}
