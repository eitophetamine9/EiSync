import { clampAbLoopBounds } from '@/lib/player/playbackErrors';
import { bulkRemoveQueueSlots, reorderQueueSlot } from '@/lib/queueEngine';
import type {
  AbLoopState,
  PlaybackAdapter,
  PlaybackDiagnosticsSnapshot,
  PlaybackRate,
  ProviderConnectionStatus,
  QueueUndoSnapshot,
  RepeatMode,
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
  crossfadeSeconds: 0,
  repeatMode: 'off',
  playbackRate: 1,
  abLoop: { startMs: null, endMs: null },
  canUndoQueue: false,
  lastUndoReason: null,
};

const MAX_UNDO_HISTORY = 10;
const ALLOWED_PLAYBACK_RATES: readonly PlaybackRate[] = [0.75, 0.85, 1, 1.15, 1.25, 1.5];

function clampPlaybackRate(rate: number): PlaybackRate {
  if (!Number.isFinite(rate)) {
    return 1;
  }
  let closest: PlaybackRate = 1;
  let minDiff = Number.POSITIVE_INFINITY;
  for (const candidate of ALLOWED_PLAYBACK_RATES) {
    const diff = Math.abs(candidate - rate);
    if (diff < minDiff) {
      minDiff = diff;
      closest = candidate;
    }
  }
  return closest;
}

export interface PlaybackControllerOptions {
  resolveYouTubeMatch?: (
    track: Track,
    excludedIds: ReadonlySet<string>,
  ) => Promise<string | null>;
}

export class PlaybackController {
  private state: UnifiedPlayerState = { ...INITIAL_PLAYER_STATE };
  private readonly adapters = new Map<TrackSource, PlaybackAdapter>();
  private readonly listeners = new Set<Listener>();
  private readonly unembeddableIds = new Set<string>();
  private readonly unembeddableListeners = new Set<UnembeddableListener>();
  private readonly resolvedYouTubeIds = new Map<string, string>();
  private readonly recoveryAttemptedTrackIds = new Set<string>();
  private readonly undoStack: QueueUndoSnapshot[] = [];
  private readonly resolveYouTubeMatchFn: (
    track: Track,
    excludedIds: ReadonlySet<string>,
  ) => Promise<string | null>;
  private lastMediaTrackId: string | null = null;
  private pendingTrackEndAdvance = false;
  private crossfadeTriggeredForTrackId: string | null = null;
  private playGeneration = 0;
  private fallbackRecoveries = 0;
  private lastRecoveryAtMs: number | null = null;
  private visibilityListener: (() => void) | null = null;

  constructor(options?: PlaybackControllerOptions) {
    this.resolveYouTubeMatchFn = options?.resolveYouTubeMatch ?? PlaybackController.defaultResolveYouTube;
    this.attachBrowserIntegrations();
  }

  private static async defaultResolveYouTube(
    track: Track,
    excludedIds: ReadonlySet<string>,
  ): Promise<string | null> {
    if (typeof fetch !== 'function') {
      return null;
    }
    try {
      const res = await fetch('/api/tracks/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceId: track.sourceId,
          title: track.title,
          artist: track.artist,
          excludeIds: Array.from(excludedIds),
        }),
      });
      if (!res.ok) {
        return null;
      }
      const data = (await res.json()) as { youtubeVideoId?: string | null };
      return typeof data.youtubeVideoId === 'string' && data.youtubeVideoId.length > 0
        ? data.youtubeVideoId
        : null;
    } catch {
      return null;
    }
  }

  private attachBrowserIntegrations(): void {
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      const mediaSession = navigator.mediaSession;
      try {
        mediaSession.setActionHandler('play', () => {
          void this.resumePlayback();
        });
        mediaSession.setActionHandler('pause', () => {
          void this.pausePlayback();
        });
        mediaSession.setActionHandler('nexttrack', () => {
          void this.next();
        });
        mediaSession.setActionHandler('previoustrack', () => {
          void this.previous();
        });
      } catch {
        return;
      }
    }

    if (typeof document !== 'undefined') {
      this.visibilityListener = () => {
        if (document.visibilityState === 'visible') {
          void this.reconcileVisibility();
        }
      };
      document.addEventListener('visibilitychange', this.visibilityListener);
    }
  }

  private syncMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }

    const mediaSession = navigator.mediaSession;
    const track = this.state.currentTrack;

    if (track && track.id !== this.lastMediaTrackId && typeof MediaMetadata !== 'undefined') {
      this.lastMediaTrackId = track.id;
      const artworkSrc = track.artworkUrl ?? '/icon.svg';
      mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.source === 'spotify' ? 'Spotify' : 'YouTube',
        artwork: [
          {
            src: artworkSrc,
            sizes: track.artworkUrl ? '512x512' : 'any',
            type: track.artworkUrl ? 'image/jpeg' : 'image/svg+xml',
          },
        ],
      });
    } else if (!track) {
      this.lastMediaTrackId = null;
      mediaSession.metadata = null;
    }

    mediaSession.playbackState = this.state.isPlaying
      ? 'playing'
      : track
        ? 'paused'
        : 'none';
  }

  registerAdapter(adapter: PlaybackAdapter): void {
    this.adapters.set(adapter.source, adapter);
  }

  getState(): UnifiedPlayerState {
    return this.state;
  }

  getDiagnostics(): PlaybackDiagnosticsSnapshot {
    return {
      activeSource: this.state.activeSource,
      fallbackRecoveries: this.fallbackRecoveries,
      unembeddableCount: this.unembeddableIds.size,
      resolvedMatchesCount: this.resolvedYouTubeIds.size,
      lastError: this.state.errorMessage,
      lastRecoveryAtMs: this.lastRecoveryAtMs,
    };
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
    this.syncMediaSession();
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

  setQueue(queue: QueuedTrack[], options?: { recordUndoReason?: string }): void {
    if (options?.recordUndoReason) {
      this.pushUndoSnapshot(options.recordUndoReason);
    }
    const filtered = queue.filter(
      (item) => !(item.track.source === 'youtube' && this.unembeddableIds.has(item.track.sourceId)),
    );
    this.setState({ queue: filtered });
  }

  pushUndoSnapshot(reason: string): void {
    this.undoStack.push({
      queue: [...this.state.queue],
      reason,
      timestampMs: Date.now(),
    });
    if (this.undoStack.length > MAX_UNDO_HISTORY) {
      this.undoStack.shift();
    }
    this.setState({
      canUndoQueue: this.undoStack.length > 0,
      lastUndoReason: this.undoStack[this.undoStack.length - 1]?.reason ?? null,
    });
  }

  undoQueueChange(): boolean {
    const snapshot = this.undoStack.pop();
    if (!snapshot) {
      return false;
    }
    this.setState({
      queue: snapshot.queue,
      canUndoQueue: this.undoStack.length > 0,
      lastUndoReason: this.undoStack[this.undoStack.length - 1]?.reason ?? null,
    });
    return true;
  }

  removeQueueItem(index: number): QueuedTrack | null {
    if (!Number.isInteger(index) || index < 0 || index >= this.state.queue.length) {
      return null;
    }
    const target = this.state.queue[index];
    if (!target) {
      return null;
    }
    this.pushUndoSnapshot(`Removed "${target.track.title}"`);
    const nextQueue = this.state.queue.filter((_, idx) => idx !== index);
    this.setState({ queue: nextQueue });
    return target;
  }

  bulkRemoveQueueItems(indices: number[]): QueuedTrack[] {
    const { nextQueue, removed } = bulkRemoveQueueSlots(this.state.queue, indices);
    if (removed.length === 0) {
      return [];
    }
    const label =
      removed.length === 1
        ? `Removed "${removed[0]!.track.title}"`
        : `Removed ${removed.length} tracks`;
    this.pushUndoSnapshot(label);
    this.setState({ queue: nextQueue });
    return removed;
  }

  playNext(track: Track): void {
    const withoutDup = this.state.queue.filter((item) => item.track.id !== track.id);
    const entry: QueuedTrack = {
      track,
      score: 1,
      targetEnergyAtSlot: track.energy ?? 0.5,
      matchReasons: ['Queued next'],
      matchSummary: 'Matched: Queued next',
      scoreBreakdown: { mood: 100, energy: 100, bpm: 100, taste: 0 },
      pinned: true,
    };
    this.pushUndoSnapshot(`Queued "${track.title}" next`);
    this.setState({ queue: [entry, ...withoutDup] });
  }

  addToQueue(track: Track): void {
    if (this.state.queue.some((item) => item.track.id === track.id)) {
      return;
    }
    const entry: QueuedTrack = {
      track,
      score: 0.9,
      targetEnergyAtSlot: track.energy ?? 0.5,
      matchReasons: ['Added to queue'],
      matchSummary: 'Matched: Added to queue',
      scoreBreakdown: { mood: 90, energy: 90, bpm: 90, taste: 0 },
    };
    this.pushUndoSnapshot(`Added "${track.title}" to queue`);
    this.setState({ queue: [...this.state.queue, entry] });
  }

  moveQueueItem(fromIndex: number, toIndex: number): void {
    const nextQueue = reorderQueueSlot(this.state.queue, fromIndex, toIndex);
    if (nextQueue === this.state.queue) {
      return;
    }
    const moved = this.state.queue[fromIndex];
    if (moved) {
      this.pushUndoSnapshot(`Moved "${moved.track.title}"`);
    }
    this.setState({ queue: nextQueue });
  }

  setCrossfadeSeconds(seconds: number): void {
    const clamped = Math.min(8, Math.max(0, Math.round(seconds)));
    this.setState({ crossfadeSeconds: clamped });
  }

  setRepeatMode(mode: RepeatMode): void {
    this.setState({ repeatMode: mode });
  }

  cycleRepeatMode(): RepeatMode {
    const current = this.state.repeatMode ?? 'off';
    const next: RepeatMode =
      current === 'off' ? 'queue' : current === 'queue' ? 'track' : 'off';
    this.setState({ repeatMode: next });
    return next;
  }

  async setPlaybackRate(rate: number): Promise<PlaybackRate> {
    const safeRate = clampPlaybackRate(rate);
    this.setState({ playbackRate: safeRate });
    if (this.state.activeSource) {
      await this.adapters.get(this.state.activeSource)?.setPlaybackRate?.(safeRate).catch(() => undefined);
    }
    return safeRate;
  }

  setLoopStart(ms: number): boolean {
    if (!Number.isFinite(ms) || ms < 0) {
      return false;
    }
    const startMs = Math.round(ms);
    const currentEnd = this.state.abLoop?.endMs ?? null;
    const nextLoop: AbLoopState = {
      startMs,
      endMs: currentEnd !== null && currentEnd > startMs + 500 ? currentEnd : null,
    };
    this.setState({ abLoop: nextLoop });
    return true;
  }

  setLoopEnd(ms: number): boolean {
    const startMs = this.state.abLoop?.startMs ?? null;
    if (startMs === null || !Number.isFinite(ms)) {
      return false;
    }
    const endMs = Math.round(ms);
    if (endMs <= startMs + 500) {
      return false;
    }
    const clamped = clampAbLoopBounds({ startMs, endMs }, this.state.durationMs);
    if (clamped.endMs === null) {
      return false;
    }
    this.setState({ abLoop: clamped });
    return true;
  }

  clearLoop(): void {
    this.setState({ abLoop: { startMs: null, endMs: null } });
  }

  updateProgress(progressMs: number, durationMs?: number): void {
    const nextDuration =
      durationMs && durationMs > 0 ? durationMs : this.state.durationMs;
    const safeProgress = Math.max(0, progressMs);
    const currentLoop = this.state.abLoop;
    const clampedLoop =
      currentLoop && (currentLoop.startMs !== null || currentLoop.endMs !== null)
        ? clampAbLoopBounds(currentLoop, nextDuration)
        : currentLoop;

    this.setState({
      progressMs: safeProgress,
      durationMs: nextDuration,
      ...(clampedLoop !== currentLoop ? { abLoop: clampedLoop } : {}),
    });

    const loop = clampedLoop;
    if (loop && loop.startMs !== null && loop.endMs !== null && safeProgress >= loop.endMs) {
      void this.seek(loop.startMs);
      return;
    }

    const crossfadeMs = (this.state.crossfadeSeconds ?? 0) * 1000;
    const activeTrack = this.state.currentTrack;
    if (
      crossfadeMs > 0 &&
      activeTrack &&
      nextDuration > 15_000 &&
      safeProgress >= nextDuration - crossfadeMs &&
      this.crossfadeTriggeredForTrackId !== activeTrack.id &&
      this.state.queue.length > 0 &&
      this.state.repeatMode !== 'track'
    ) {
      this.crossfadeTriggeredForTrackId = activeTrack.id;
      void this.performCrossfadeAdvance(crossfadeMs);
    }
  }

  private async performCrossfadeAdvance(crossfadeMs: number): Promise<void> {
    const generation = this.playGeneration;
    const activeSource = this.state.activeSource;
    const activeAdapter = activeSource ? this.adapters.get(activeSource) : null;
    if (activeAdapter?.rampVolume) {
      await activeAdapter.rampVolume(0.05, Math.round(crossfadeMs * 0.5)).catch(() => undefined);
    }
    if (generation !== this.playGeneration || !this.state.isPlaying) {
      return;
    }
    const [nextItem, ...rest] = this.state.queue;
    if (!nextItem) {
      return;
    }
    this.setState({ queue: rest });
    await this.playTrack(nextItem.track, {
      pushCurrentToHistory: true,
      fadeInMs: Math.round(crossfadeMs * 0.5),
    });
  }

  markPendingTrackEnd(): void {
    this.pendingTrackEndAdvance = true;
  }

  async reconcileVisibility(): Promise<void> {
    if (this.pendingTrackEndAdvance) {
      this.pendingTrackEndAdvance = false;
      await this.next();
      return;
    }

    const activeSource = this.state.activeSource;
    if (!activeSource || !this.state.currentTrack) {
      return;
    }

    const adapter = this.adapters.get(activeSource);
    const snapshot = await adapter?.syncState?.();
    if (!snapshot) {
      return;
    }

    if (snapshot.ended) {
      await this.next();
      return;
    }

    this.setState({
      isPlaying: snapshot.isPlaying,
      progressMs: snapshot.positionMs,
      durationMs: snapshot.durationMs > 0 ? snapshot.durationMs : this.state.durationMs,
    });
  }

  private async resolveYouTubeFallbackId(track: Track): Promise<string | null> {
    const cacheKey = track.id;
    const cachedMatch = this.resolvedYouTubeIds.get(cacheKey);
    if (track.youtubeVideoId && !this.unembeddableIds.has(track.youtubeVideoId)) {
      return track.youtubeVideoId;
    }
    if (cachedMatch && !this.unembeddableIds.has(cachedMatch)) {
      return cachedMatch;
    }
    const resolved = await this.resolveYouTubeMatchFn(track, this.unembeddableIds);
    if (resolved && !this.unembeddableIds.has(resolved)) {
      this.resolvedYouTubeIds.set(cacheKey, resolved);
      return resolved;
    }
    return null;
  }

  async playTrack(
    track: Track,
    options?: { pushCurrentToHistory?: boolean; statusNotice?: string | null; fadeInMs?: number },
  ): Promise<void> {
    const generation = ++this.playGeneration;
    this.pendingTrackEndAdvance = false;
    this.crossfadeTriggeredForTrackId = null;
    if (this.state.currentTrack?.id !== track.id) {
      this.setState({ abLoop: { startMs: null, endMs: null } });
    }

    if (track.source === 'youtube' && this.unembeddableIds.has(track.sourceId)) {
      await this.handleEmbedBlocked(track.sourceId);
      return;
    }

    if (track.source === 'youtube' && track.sourceId.startsWith('pending:')) {
      const resolvedId = await this.resolveYouTubeFallbackId(track);
      if (generation !== this.playGeneration) {
        return;
      }
      if (resolvedId) {
        await this.playTrack(
          {
            ...track,
            id: `youtube:${resolvedId}`,
            sourceId: resolvedId,
            youtubeVideoId: resolvedId,
          },
          options,
        );
        return;
      }

      const remaining = this.state.queue.filter((item) => item.track.id !== track.id);
      this.setState({
        queue: remaining,
        errorMessage: 'Stream unavailable for track — skipped',
      });
      if (remaining[0]?.track) {
        await this.next();
      }
      return;
    }

    if (track.source === 'spotify' && this.state.providerStatus.spotify !== 'ready') {
      const directMatch = await this.resolveYouTubeFallbackId(track);
      if (generation !== this.playGeneration) {
        return;
      }

      if (directMatch) {
        await this.playTrack(
          {
            ...track,
            id: `youtube:${directMatch}`,
            source: 'youtube',
            sourceId: directMatch,
            youtubeVideoId: directMatch,
            spotifySourceId: track.sourceId,
          },
          {
            ...options,
            statusNotice: options?.statusNotice ?? 'Spotify disconnected — playing YouTube match',
          },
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
      void prevAdapter?.setVolume(this.state.volume).catch(() => undefined);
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
      if (options?.fadeInMs && options.fadeInMs > 0 && adapter.rampVolume) {
        void adapter.setVolume(0.06).catch(() => undefined);
        await adapter.loadAndPlay(track);
        void adapter.rampVolume(this.state.volume, options.fadeInMs).catch(() => undefined);
      } else {
        void adapter.setVolume(this.state.volume).catch(() => undefined);
        await adapter.loadAndPlay(track);
      }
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
      current &&
      current.source === 'youtube' &&
      !this.recoveryAttemptedTrackIds.has(current.id)
    ) {
      const generation = this.playGeneration;
      this.recoveryAttemptedTrackIds.add(current.id);
      const alternateId = await this.resolveYouTubeMatchFn(current, this.unembeddableIds).catch(
        () => null,
      );
      if (generation !== this.playGeneration) {
        return;
      }
      if (alternateId && alternateId !== videoId && !this.unembeddableIds.has(alternateId)) {
        this.resolvedYouTubeIds.set(current.id, alternateId);
        this.fallbackRecoveries += 1;
        this.lastRecoveryAtMs = Date.now();
        await this.playTrack(
          {
            ...current,
            id: `youtube:${alternateId}`,
            sourceId: alternateId,
            youtubeVideoId: alternateId,
          },
          {
            statusNotice: 'Embed restricted — auto-recovered with alternate YouTube stream',
          },
        );
        return;
      }
    }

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

  async replayFromHistory(track: Track): Promise<void> {
    await this.playTrack(track, {
      pushCurrentToHistory: true,
      statusNotice: `Replaying "${track.title}" from history`,
    });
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

  async pausePlayback(): Promise<void> {
    const { activeSource, isPlaying, volume } = this.state;
    this.playGeneration += 1;
    this.crossfadeTriggeredForTrackId = null;
    if (!activeSource || !isPlaying) {
      return;
    }
    const adapter = this.adapters.get(activeSource);
    await adapter?.pause();
    await adapter?.setVolume(volume).catch(() => undefined);
    this.setState({ isPlaying: false });
  }

  async fadeOutAndPause(fadeMs = 4000): Promise<void> {
    const { activeSource, isPlaying, volume } = this.state;
    this.playGeneration += 1;
    this.crossfadeTriggeredForTrackId = null;
    if (!activeSource || !isPlaying) {
      return;
    }
    const adapter = this.adapters.get(activeSource);
    if (!adapter) {
      return;
    }
    if (adapter.rampVolume && fadeMs > 0) {
      await adapter.rampVolume(0.02, fadeMs).catch(() => undefined);
    }
    await adapter.pause().catch(() => undefined);
    await adapter.setVolume(volume).catch(() => undefined);
    this.setState({
      isPlaying: false,
      errorMessage: 'Sleep timer ended — playback faded out and paused',
    });
  }

  setRadioAutoplay(enabled: boolean): void {
    this.setState({ radioAutoplay: enabled });
  }

  async resumePlayback(): Promise<void> {
    const { currentTrack, activeSource, isPlaying, queue } = this.state;
    if (!currentTrack || !activeSource) {
      const first = queue[0];
      if (first) {
        this.setState({ queue: queue.slice(1) });
        await this.playTrack(first.track);
      }
      return;
    }
    if (isPlaying) {
      return;
    }
    const adapter = this.adapters.get(activeSource);
    if (!adapter) {
      return;
    }
    if (adapter.unmuteAndResume) {
      await adapter.unmuteAndResume();
    } else {
      await adapter.resume();
    }
    this.setState({ isPlaying: true, isAudioMuted: false });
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

    if (isPlaying && isAudioMuted) {
      await this.unmuteAndResume();
      return;
    }

    if (isPlaying) {
      await this.pausePlayback();
    } else {
      await this.resumePlayback();
    }
  }

  async next(options?: { fromTrackEnd?: boolean }): Promise<void> {
    this.pendingTrackEndAdvance = false;

    if (options?.fromTrackEnd && this.state.repeatMode === 'track' && this.state.currentTrack) {
      await this.seek(0);
      if (this.state.activeSource) {
        await this.adapters.get(this.state.activeSource)?.resume().catch(() => undefined);
      }
      this.setState({ isPlaying: true });
      return;
    }

    const [nextItem, ...restQueue] = this.state.queue;
    if (!nextItem) {
      if (this.state.repeatMode === 'queue') {
        const cyclePool: Track[] = [
          ...this.state.history,
          ...(this.state.currentTrack ? [this.state.currentTrack] : []),
        ];
        if (cyclePool.length > 0) {
          const [first, ...rest] = cyclePool;
          const rebuilt: QueuedTrack[] = rest.map((track) => ({
            track,
            score: 0.9,
            targetEnergyAtSlot: track.energy ?? 0.5,
            matchReasons: ['Repeat queue'],
            matchSummary: 'Matched: Repeat queue',
            scoreBreakdown: { mood: 90, energy: 90, bpm: 90, taste: 0 },
          }));
          this.setState({ queue: rebuilt, history: [] });
          if (first) {
            await this.playTrack(first, { pushCurrentToHistory: false });
          }
          return;
        }
      }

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
            scoreBreakdown: { mood: 100, energy: 100, bpm: 100, taste: 0 },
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
    if (typeof document !== 'undefined' && this.visibilityListener) {
      document.removeEventListener('visibilitychange', this.visibilityListener);
      this.visibilityListener = null;
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', null);
        navigator.mediaSession.setActionHandler('pause', null);
        navigator.mediaSession.setActionHandler('nexttrack', null);
        navigator.mediaSession.setActionHandler('previoustrack', null);
      } catch {
        return;
      }
    }
    for (const adapter of this.adapters.values()) {
      adapter.destroy();
    }
    this.adapters.clear();
    this.listeners.clear();
    this.unembeddableListeners.clear();
  }
}
