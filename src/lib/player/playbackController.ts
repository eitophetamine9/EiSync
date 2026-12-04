import type {
  PlaybackAdapter,
  ProviderConnectionStatus,
  UnifiedPlayerState,
} from '@/types/player';
import type { QueuedTrack } from '@/types/queue';
import type { Track, TrackSource } from '@/types/track';

type Listener = (state: UnifiedPlayerState) => void;
type UnembeddableListener = (videoIds: ReadonlySet<string>) => void;

export const INITIAL_PLAYER_STATE: UnifiedPlayerState = {
  currentTrack: null,
  isPlaying: false,
  isAudioMuted: false,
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

export class PlaybackController {
  private state: UnifiedPlayerState = { ...INITIAL_PLAYER_STATE };
  private readonly adapters = new Map<TrackSource, PlaybackAdapter>();
  private readonly listeners = new Set<Listener>();
  private readonly unembeddableIds = new Set<string>();
  private readonly unembeddableListeners = new Set<UnembeddableListener>();

  registerAdapter(adapter: PlaybackAdapter): void {
    this.adapters.set(adapter.source, adapter);
  }

  getState(): UnifiedPlayerState {
    return this.state;
  }

  getUnembeddableIds(): ReadonlySet<string> {
    return this.unembeddableIds;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  subscribeUnembeddable(listener: UnembeddableListener): () => void {
    this.unembeddableListeners.add(listener);
    return () => {
      this.unembeddableListeners.delete(listener);
    };
  }

  private setState(patch: Partial<UnifiedPlayerState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private notifyUnembeddable(): void {
    for (const listener of this.unembeddableListeners) {
      listener(this.unembeddableIds);
    }
  }

  setProviderStatus(
    source: TrackSource,
    status: ProviderConnectionStatus,
    errorMessage?: string,
  ): void {
    this.setState({
      providerStatus: {
        ...this.state.providerStatus,
        [source]: status,
      },
      errorMessage: errorMessage ?? (status === 'error' ? this.state.errorMessage : null),
    });
  }

  setAudioMuted(isAudioMuted: boolean): void {
    if (this.state.isAudioMuted !== isAudioMuted) {
      this.setState({ isAudioMuted });
    }
  }

  setQueue(queue: QueuedTrack[]): void {
    const filtered = queue.filter(
      (item) => !(item.track.source === 'youtube' && this.unembeddableIds.has(item.track.sourceId)),
    );
    this.setState({ queue: filtered });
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

  async playTrack(
    track: Track,
    options?: { pushCurrentToHistory?: boolean; statusNotice?: string | null },
  ): Promise<void> {
    if (track.source === 'youtube' && this.unembeddableIds.has(track.sourceId)) {
      await this.handleEmbedBlocked(track.sourceId);
      return;
    }

    if (track.source === 'spotify' && this.state.providerStatus.spotify !== 'ready') {
      if (track.youtubeVideoId && !this.unembeddableIds.has(track.youtubeVideoId)) {
        await this.playTrack(
          {
            ...track,
            id: `youtube:${track.youtubeVideoId}`,
            source: 'youtube',
            sourceId: track.youtubeVideoId,
            spotifySourceId: track.sourceId,
          },
          options,
        );
        return;
      }

      const previousSource = this.state.activeSource;
      if (previousSource && previousSource !== 'spotify') {
        await this.adapters.get(previousSource)?.pause().catch(() => undefined);
      }

      this.setState({
        currentTrack: track,
        activeSource: 'spotify',
        isPlaying: false,
        progressMs: 0,
        durationMs: track.durationMs,
        errorMessage:
          'Spotify device unavailable — connect Spotify in the header or skip to a YouTube track',
      });
      return;
    }

    const previousSource = this.state.activeSource;
    const previousTrack = this.state.currentTrack;

    if (previousSource && previousSource !== track.source) {
      const prevAdapter = this.adapters.get(previousSource);
      void prevAdapter?.pause().catch(() => undefined);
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
      errorMessage: options?.statusNotice ?? null,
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
      void adapter.setVolume(this.state.volume).catch(() => undefined);
      await adapter.loadAndPlay(track);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Playback start failed';
      this.setState({
        isPlaying: false,
        errorMessage: message,
      });
    }
  }

  async handleEmbedBlocked(videoId: string): Promise<void> {
    if (videoId) {
      this.unembeddableIds.add(videoId);
      this.notifyUnembeddable();
    }

    const current = this.state.currentTrack;
    const cleanedQueue = this.state.queue.filter(
      (item) => !(item.track.source === 'youtube' && item.track.sourceId === videoId),
    );
    this.setState({ queue: cleanedQueue });

    if (
      current?.spotifySourceId &&
      this.state.providerStatus.spotify === 'ready'
    ) {
      const spotifyFallback: Track = {
        ...current,
        id: `spotify:${current.spotifySourceId}`,
        source: 'spotify',
        sourceId: current.spotifySourceId,
      };
      await this.playTrack(spotifyFallback, {
        statusNotice: 'Embed blocked by uploader — switched to Spotify match',
      });
      return;
    }

    const nextPlayableIndex = cleanedQueue.findIndex(
      (item) =>
        item.track.source === 'youtube' ||
        this.state.providerStatus.spotify === 'ready' ||
        Boolean(item.track.youtubeVideoId),
    );

    if (nextPlayableIndex === -1) {
      this.setState({
        isPlaying: false,
        errorMessage: 'Embed blocked by uploader — no playable tracks left in queue',
      });
      return;
    }

    const nextItem = cleanedQueue[nextPlayableIndex]!;
    const remaining = cleanedQueue.filter((_, idx) => idx !== nextPlayableIndex);
    this.setState({ queue: remaining });
    await this.playTrack(nextItem.track, {
      statusNotice: 'Embed blocked by uploader — skipped to next track',
    });
  }

  async handleStallTimeout(videoId: string): Promise<void> {
    const current = this.state.currentTrack;
    if (!current || current.source !== 'youtube' || current.sourceId !== videoId || !this.state.isPlaying) {
      return;
    }
    const nextItem = this.state.queue[0];
    if (!nextItem) {
      this.setState({
        isPlaying: false,
        errorMessage: 'Playback stalled — try another track or re-roll the queue',
      });
      return;
    }
    this.setState({ queue: this.state.queue.slice(1) });
    await this.playTrack(nextItem.track, {
      pushCurrentToHistory: true,
      statusNotice: 'Stream stalled — skipped to next track',
    });
  }

  async skipToNextYouTube(): Promise<void> {
    const nextIndex = this.state.queue.findIndex(
      (item) =>
        (item.track.source === 'youtube' && !this.unembeddableIds.has(item.track.sourceId)) ||
        (item.track.youtubeVideoId && !this.unembeddableIds.has(item.track.youtubeVideoId)),
    );

    if (nextIndex === -1) {
      this.setState({
        isPlaying: false,
        errorMessage: 'No playable YouTube tracks remaining in queue',
      });
      return;
    }

    const target = this.state.queue[nextIndex]!;
    const rest = this.state.queue.slice(nextIndex + 1);
    this.setState({ queue: rest });
    await this.playTrack(target.track, { pushCurrentToHistory: true });
  }

  async unmuteAndResume(): Promise<void> {
    const activeSource = this.state.activeSource;
    if (!activeSource) {
      return;
    }
    const adapter = this.adapters.get(activeSource);
    if (adapter?.unmuteAndResume) {
      await adapter.unmuteAndResume();
    } else if (adapter) {
      await adapter.setVolume(this.state.volume);
      await adapter.resume();
    }
    this.setState({ isAudioMuted: false, isPlaying: true });
  }

  async togglePlayPause(): Promise<void> {
    const { currentTrack, activeSource, isPlaying, queue, isAudioMuted } = this.state;

    if (!currentTrack || !activeSource) {
      const first = queue[0];
      if (first) {
        this.setState({ queue: queue.slice(1) });
        await this.playTrack(first.track);
      }
      return;
    }

    if (currentTrack.source === 'spotify' && this.state.providerStatus.spotify !== 'ready') {
      await this.playTrack(currentTrack);
      return;
    }

    const adapter = this.adapters.get(activeSource);
    if (!adapter) {
      return;
    }

    if (isPlaying && isAudioMuted) {
      await this.unmuteAndResume();
      return;
    }

    if (isPlaying) {
      await adapter.pause();
      this.setState({ isPlaying: false });
    } else {
      if (adapter.unmuteAndResume) {
        await adapter.unmuteAndResume();
      } else {
        await adapter.resume();
      }
      this.setState({ isPlaying: true, isAudioMuted: false });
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
    this.setState({ volume: clamped, isAudioMuted: clamped === 0 });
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
    this.unembeddableListeners.clear();
  }
}
