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
    seek: vi.fn<PlaybackAdapter['seek']>().mockResolvedValue(undefined),
    setVolume: vi.fn<PlaybackAdapter['setVolume']>().mockResolvedValue(undefined),
    destroy: vi.fn<PlaybackAdapter['destroy']>(),
  };
}

function makeTrack(source: TrackSource, id: string): Track {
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
  };
}

function makeQueued(track: Track): QueuedTrack {
  return {
    track,
    score: 0.9,
    targetEnergyAtSlot: 0.5,
    matchReasons: ['Late-Night'],
    matchSummary: 'Matched: Late-Night',
  };
}

describe('PlaybackController', () => {
  it('pauses active Spotify adapter when handing off to YouTube track', async () => {
    const controller = new PlaybackController();
    const spotify = createMockAdapter('spotify');
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(spotify);
    controller.registerAdapter(youtube);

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

  it('toggles play/pause on the active adapter', async () => {
    const controller = new PlaybackController();
    const youtube = createMockAdapter('youtube');
    controller.registerAdapter(youtube);

    await controller.playTrack(makeTrack('youtube', 'yt1'));
    expect(controller.getState().isPlaying).toBe(true);

    await controller.togglePlayPause();
    expect(youtube.pause).toHaveBeenCalledTimes(1);
    expect(controller.getState().isPlaying).toBe(false);

    await controller.togglePlayPause();
    expect(youtube.resume).toHaveBeenCalledTimes(1);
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
});
