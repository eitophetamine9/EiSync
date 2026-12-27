import { describe, expect, it, vi } from 'vitest';
import { PlaybackController } from './playbackController';
import type { PlaybackAdapter } from '@/types/player';
import type { QueuedTrack } from '@/types/queue';
import type { Track, TrackSource } from '@/types/track';

function createMockAdapter(source: TrackSource) {
  return {
    source,
    loadAndPlay: vi.fn<PlaybackAdapter['loadAndPlay']>().mockResolvedValue(undefined),
    pause: vi.fn<PlaybackAdapter['pause']>().mockResolvedValue(undefined),
    resume: vi.fn<PlaybackAdapter['resume']>().mockResolvedValue(undefined),
    unmuteAndResume: vi.fn<NonNullable<PlaybackAdapter['unmuteAndResume']>>().mockResolvedValue(undefined),
    syncState: vi.fn<NonNullable<PlaybackAdapter['syncState']>>().mockResolvedValue(null),
    seek: vi.fn<PlaybackAdapter['seek']>().mockResolvedValue(undefined),
    setVolume: vi.fn<PlaybackAdapter['setVolume']>().mockResolvedValue(undefined),
    setPlaybackRate: vi.fn<NonNullable<PlaybackAdapter['setPlaybackRate']>>().mockResolvedValue(undefined),
    rampVolume: vi.fn<NonNullable<PlaybackAdapter['rampVolume']>>().mockResolvedValue(undefined),
    destroy: vi.fn<PlaybackAdapter['destroy']>(),
  };
}

function makeTrack(source: TrackSource, id: string, overrides?: Partial<Track>): Track {
  return {
    id: `${source}:${id}`,
    title: `Track ${id}`,
    artist: `Artist ${id}`,
    durationMs: 180_000,
    artworkUrl: null,
    source,
    sourceId: id,
    isrc: null,
    moodTags: ['Late-Night'],
    energy: 0.5,
    bpm: 115,
    ...overrides,
  };
}

function makeQueued(track: Track): QueuedTrack {
  return {
    track,
    score: 0.9,
    targetEnergyAtSlot: 0.5,
    matchReasons: ['Late-Night'],
    matchSummary: 'Matched: Late-Night',
    scoreBreakdown: { mood: 100, energy: 90, bpm: 100, taste: 0 },
  };
}

describe('PlaybackController', () => {
  it('pauses active Spotify adapter when handing off to YouTube track', async () => {
    const controller = new PlaybackController();
    const spotify = createMockAdapter('spotify');
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(spotify);
    controller.registerAdapter(youtube);
    controller.setProviderStatus('spotify', 'ready');

    const spotifyTrack = makeTrack('spotify', 'sp1');
    const youtubeTrack = makeTrack('youtube', 'yt1');

    controller.setQueue([makeQueued(youtubeTrack)]);
    await controller.playTrack(spotifyTrack);
    expect(controller.getState().activeSource).toBe('spotify');
    expect(spotify.loadAndPlay).toHaveBeenCalledWith(spotifyTrack);

    await controller.next();
    expect(spotify.pause).toHaveBeenCalledTimes(1);
    expect(youtube.loadAndPlay).toHaveBeenCalledWith(youtubeTrack);
    expect(controller.getState().activeSource).toBe('youtube');
    expect(controller.getState().currentTrack?.id).toBe('youtube:yt1');
    expect(controller.getState().history.map((t) => t.id)).toEqual(['spotify:sp1']);
  });

  it('toggles play/pause and unmutes on the active adapter', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    await controller.playTrack(makeTrack('youtube', 'yt1'));
    expect(controller.getState().isPlaying).toBe(true);

    await controller.togglePlayPause();
    expect(youtube.pause).toHaveBeenCalledTimes(1);
    expect(controller.getState().isPlaying).toBe(false);

    await controller.togglePlayPause();
    expect(youtube.unmuteAndResume).toHaveBeenCalledTimes(1);
    expect(controller.getState().isPlaying).toBe(true);
  });

  it('records unembeddable videoIds and skips to next playable track on embed block', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const blocked = makeTrack('youtube', 'blocked150');
    const playable = makeTrack('youtube', 'ok1');
    controller.setQueue([makeQueued(blocked), makeQueued(playable)]);

    await controller.playTrack(blocked);
    await controller.handleEmbedBlocked('blocked150');

    expect(controller.getUnembeddableIds().has('blocked150')).toBe(true);
    expect(controller.getState().currentTrack?.id).toBe('youtube:ok1');
    expect(controller.getState().errorMessage).toBe(
      'Embed blocked by uploader — skipped to next track',
    );
  });

  it('switches to linked Spotify match when YouTube embed is blocked and Spotify is ready', async () => {
    const controller = new PlaybackController();
    const spotify = createMockAdapter('spotify');
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(spotify);
    controller.registerAdapter(youtube);
    controller.setProviderStatus('spotify', 'ready');

    const ytWithSpotify = makeTrack('youtube', 'blocked101', {
      spotifySourceId: 'spMatch99',
    });
    await controller.playTrack(ytWithSpotify);
    await controller.handleEmbedBlocked('blocked101');

    expect(controller.getState().currentTrack?.id).toBe('spotify:spMatch99');
    expect(controller.getState().errorMessage).toBe(
      'Embed blocked by uploader — switched to Spotify match',
    );
  });

  it('shows clear notice on disconnected Spotify track and skips cleanly to next YouTube track', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const spTrack = makeTrack('spotify', 'spOnly');
    const ytTrack = makeTrack('youtube', 'ytNext');
    controller.setQueue([makeQueued(ytTrack)]);

    await controller.playTrack(spTrack);
    expect(controller.getState().isPlaying).toBe(false);
    expect(controller.getState().errorMessage).toContain('Spotify device unavailable');

    await controller.skipToNextYouTube();
    expect(controller.getState().currentTrack?.id).toBe('youtube:ytNext');
    expect(controller.getState().isPlaying).toBe(true);
  });

  it('reorders queue items cleanly', () => {
    const controller = new PlaybackController();
    const t1 = makeQueued(makeTrack('spotify', '1'));
    const t2 = makeQueued(makeTrack('youtube', '2'));
    const t3 = makeQueued(makeTrack('spotify', '3'));

    controller.setQueue([t1, t2, t3]);
    controller.moveQueueItem(0, 2);

    expect(controller.getState().queue.map((item) => item.track.id)).toEqual([
      'youtube:2',
      'spotify:3',
      'spotify:1',
    ]);
  });

  it('reconciles ended state on visibility return and advances to next track', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    youtube.syncState.mockResolvedValue({
      isPlaying: false,
      positionMs: 180_000,
      durationMs: 180_000,
      ended: true,
    });
    controller.registerAdapter(youtube);

    const first = makeTrack('youtube', 'ytFirst');
    const second = makeTrack('youtube', 'ytSecond');
    controller.setQueue([makeQueued(second)]);

    await controller.playTrack(first);
    await controller.reconcileVisibility();

    expect(controller.getState().currentTrack?.id).toBe('youtube:ytSecond');
    expect(controller.getState().isPlaying).toBe(true);
  });

  it('auto-resolves Spotify track to YouTube fallback when Spotify is disconnected', async () => {
    const resolveYouTubeMatch = vi.fn().mockResolvedValue('ytFallback99');
    const controller = new PlaybackController({ resolveYouTubeMatch });
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const spotifyTrack = makeTrack('spotify', 'spNoLocalMatch');
    await controller.playTrack(spotifyTrack);

    expect(resolveYouTubeMatch).toHaveBeenCalledTimes(1);
    expect(controller.getState().activeSource).toBe('youtube');
    expect(controller.getState().currentTrack?.sourceId).toBe('ytFallback99');
    expect(controller.getState().isPlaying).toBe(true);
    expect(youtube.loadAndPlay).toHaveBeenCalledTimes(1);
  });

  it('lazily resolves pending discovered catalog tracks to YouTube before playing', async () => {
    const resolveYouTubeMatch = vi.fn().mockResolvedValue('ytLazyResolved1');
    const controller = new PlaybackController({ resolveYouTubeMatch });
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const pendingTrack = makeTrack('youtube', 'pending:deezer:42');
    await controller.playTrack(pendingTrack);

    expect(resolveYouTubeMatch).toHaveBeenCalledTimes(1);
    expect(controller.getState().currentTrack?.sourceId).toBe('ytLazyResolved1');
    expect(controller.getState().isPlaying).toBe(true);
    expect(youtube.loadAndPlay).toHaveBeenCalledTimes(1);
  });

  it('replays a track from session history cleanly', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const first = makeTrack('youtube', 'hist1');
    const second = makeTrack('youtube', 'hist2');
    controller.setQueue([makeQueued(second)]);

    await controller.playTrack(first);
    await controller.next();
    expect(controller.getState().history.map((item) => item.id)).toEqual(['youtube:hist1']);

    await controller.replayFromHistory(first);
    expect(controller.getState().currentTrack?.id).toBe('youtube:hist1');
    expect(controller.getState().isPlaying).toBe(true);
  });

  it('fades volume out, pauses, and restores master volume on fadeOutAndPause', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    await controller.playTrack(makeTrack('youtube', 'sleep1'));
    await controller.fadeOutAndPause(200);

    expect(youtube.rampVolume).toHaveBeenCalledWith(0.02, 200);
    expect(youtube.pause).toHaveBeenCalledTimes(1);
    expect(controller.getState().isPlaying).toBe(false);
    expect(controller.getState().errorMessage).toContain('Sleep timer ended');
  });

  it('supports removeQueueItem, playNext deduplication, addToQueue, and bounded undo stack', () => {
    const controller = new PlaybackController();
    const t1 = makeTrack('youtube', 'q1');
    const t2 = makeTrack('youtube', 'q2');
    const t3 = makeTrack('youtube', 'q3');
    controller.setQueue([makeQueued(t1), makeQueued(t2)]);

    expect(controller.removeQueueItem(-1)).toBeNull();
    expect(controller.removeQueueItem(99)).toBeNull();
    expect(controller.undoQueueChange()).toBe(false);

    const removed = controller.removeQueueItem(0);
    expect(removed?.track.id).toBe('youtube:q1');
    expect(controller.getState().queue.map((i) => i.track.id)).toEqual(['youtube:q2']);
    expect(controller.getState().canUndoQueue).toBe(true);

    expect(controller.undoQueueChange()).toBe(true);
    expect(controller.getState().queue.map((i) => i.track.id)).toEqual([
      'youtube:q1',
      'youtube:q2',
    ]);

    controller.playNext(t2);
    expect(controller.getState().queue.map((i) => i.track.id)).toEqual([
      'youtube:q2',
      'youtube:q1',
    ]);
    expect(controller.getState().queue[0]?.pinned).toBe(true);

    controller.addToQueue(t3);
    controller.addToQueue(t3);
    expect(controller.getState().queue.map((i) => i.track.id)).toEqual([
      'youtube:q2',
      'youtube:q1',
      'youtube:q3',
    ]);

    for (let i = 0; i < 15; i += 1) {
      controller.pushUndoSnapshot(`step ${i}`);
    }
    let popped = 0;
    while (controller.undoQueueChange()) {
      popped += 1;
    }
    expect(popped).toBe(10);
    expect(controller.getState().canUndoQueue).toBe(false);
  });

  it('handles repeat modes (track & queue), playback rate clamping, and A-B loop wraparound edge cases', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const t1 = makeTrack('youtube', 'rep1');
    const t2 = makeTrack('youtube', 'rep2');
    controller.setQueue([makeQueued(t2)]);
    await controller.playTrack(t1);

    expect(await controller.setPlaybackRate(Number.NaN)).toBe(1);
    expect(await controller.setPlaybackRate(99)).toBe(1.5);
    expect(await controller.setPlaybackRate(0.1)).toBe(0.75);
    expect(youtube.setPlaybackRate).toHaveBeenLastCalledWith(0.75);

    expect(controller.setLoopEnd(5000)).toBe(false);
    expect(controller.setLoopStart(-100)).toBe(false);
    expect(controller.setLoopStart(10_000)).toBe(true);
    expect(controller.setLoopEnd(10_200)).toBe(false);
    expect(controller.setLoopEnd(20_000)).toBe(true);

    controller.updateProgress(20_500, 180_000);
    expect(youtube.seek).toHaveBeenCalledWith(10_000);

    controller.setRepeatMode('track');
    await controller.next({ fromTrackEnd: true });
    expect(controller.getState().currentTrack?.id).toBe('youtube:rep1');
    expect(youtube.seek).toHaveBeenCalledWith(0);

    controller.setRepeatMode('queue');
    await controller.next({ fromTrackEnd: false });
    expect(controller.getState().currentTrack?.id).toBe('youtube:rep2');
    expect(controller.getState().abLoop).toEqual({ startMs: null, endMs: null });

    await controller.next({ fromTrackEnd: true });
    expect(controller.getState().currentTrack?.id).toBe('youtube:rep1');
  });

  it('auto-recovers embed-blocked YouTube tracks via fallback resolver and records diagnostics', async () => {
    const resolveYouTubeMatch = vi.fn().mockResolvedValue('altVid12345');
    const controller = new PlaybackController({ resolveYouTubeMatch });
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const blockedTrack = makeTrack('youtube', 'blocked1234');
    await controller.playTrack(blockedTrack);
    await controller.handleEmbedBlocked('blocked1234');

    expect(resolveYouTubeMatch).toHaveBeenCalledTimes(1);
    expect(controller.getState().currentTrack?.sourceId).toBe('altVid12345');
    expect(controller.getDiagnostics().fallbackRecoveries).toBe(1);
    expect(controller.getDiagnostics().unembeddableCount).toBe(1);
  });

  it('guards against stale async playTrack calls when user rapidly skips tracks', async () => {
    let resolveSlow!: (id: string | null) => void;
    const slowPromise = new Promise<string | null>((resolve) => {
      resolveSlow = resolve;
    });
    const resolveYouTubeMatch = vi.fn().mockReturnValue(slowPromise);
    const controller = new PlaybackController({ resolveYouTubeMatch });
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const pendingTrack = makeTrack('youtube', 'pending:slow-1');
    const fastTrack = makeTrack('youtube', 'fastVid1234');

    const slowPlay = controller.playTrack(pendingTrack);
    await controller.playTrack(fastTrack);
    resolveSlow('lateVid9999');
    await slowPlay;

    expect(controller.getState().currentTrack?.sourceId).toBe('fastVid1234');
  });

  it('supports undo for moveQueueItem and bulkRemoveQueueItems', () => {
    const controller = new PlaybackController();
    const t1 = makeTrack('youtube', 'u1');
    const t2 = makeTrack('youtube', 'u2');
    const t3 = makeTrack('youtube', 'u3');
    controller.setQueue([makeQueued(t1), makeQueued(t2), makeQueued(t3)]);

    controller.moveQueueItem(2, 0);
    expect(controller.getState().queue.map((q) => q.track.id)).toEqual([
      'youtube:u3',
      'youtube:u1',
      'youtube:u2',
    ]);
    expect(controller.undoQueueChange()).toBe(true);
    expect(controller.getState().queue.map((q) => q.track.id)).toEqual([
      'youtube:u1',
      'youtube:u2',
      'youtube:u3',
    ]);

    const removed = controller.bulkRemoveQueueItems([0, 2]);
    expect(removed).toHaveLength(2);
    expect(controller.getState().queue.map((q) => q.track.id)).toEqual(['youtube:u2']);
    expect(controller.undoQueueChange()).toBe(true);
    expect(controller.getState().queue.map((q) => q.track.id)).toEqual([
      'youtube:u1',
      'youtube:u2',
      'youtube:u3',
    ]);
  });

  it('supports 8s Club Blend crossfade, pops queue[0] cleanly without double-play, and aborts on pause', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    let finishRamp!: () => void;
    youtube.rampVolume = vi.fn().mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          finishRamp = resolve;
        }),
    );
    controller.registerAdapter(youtube);

    controller.setCrossfadeSeconds(8);
    expect(controller.getState().crossfadeSeconds).toBe(8);

    const t1 = makeTrack('youtube', 'cf1');
    const t2 = makeTrack('youtube', 'cf2');
    const t3 = makeTrack('youtube', 'cf3');
    controller.setQueue([makeQueued(t2), makeQueued(t3)]);
    await controller.playTrack(t1);

    controller.updateProgress(175_000, 180_000);
    finishRamp();
    await Promise.resolve();
    await Promise.resolve();

    expect(controller.getState().currentTrack?.id).toBe('youtube:cf2');
    expect(controller.getState().queue.map((q) => q.track.id)).toEqual(['youtube:cf3']);

    controller.updateProgress(175_000, 180_000);
    await controller.pausePlayback();
    finishRamp();
    await Promise.resolve();
    await Promise.resolve();

    expect(controller.getState().isPlaying).toBe(false);
    expect(controller.getState().currentTrack?.id).toBe('youtube:cf2');
  });

  it('aborts stale handleEmbedBlocked fallback recovery when user skips mid-resolution', async () => {
    let resolveFallback!: (id: string | null) => void;
    const resolveYouTubeMatch = vi.fn().mockImplementation(
      () =>
        new Promise<string | null>((resolve) => {
          resolveFallback = resolve;
        }),
    );
    const controller = new PlaybackController({ resolveYouTubeMatch });
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    const blocked = makeTrack('youtube', 'blk12345678');
    const manualNext = makeTrack('youtube', 'man12345678');
    await controller.playTrack(blocked);

    const recovery = controller.handleEmbedBlocked('blk12345678');
    await controller.playTrack(manualNext);
    resolveFallback('staleAlt123');
    await recovery;

    expect(controller.getState().currentTrack?.sourceId).toBe('man12345678');
  });
});
