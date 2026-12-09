import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerMediaSessionActions, syncNavigatorMediaSession } from './useMediaSession';
import type { Track } from '@/types/track';

const sampleTrack: Track = {
  id: 'youtube:ms1',
  title: 'Nightcall',
  artist: 'Kavinsky',
  durationMs: 258_000,
  artworkUrl: null,
  source: 'youtube',
  sourceId: 'ms1',
  isrc: null,
  moodTags: ['Late-Night'],
  energy: 0.55,
  bpm: 91,
};

const originalMediaSession = Object.getOwnPropertyDescriptor(navigator, 'mediaSession');

afterEach(() => {
  if (originalMediaSession) {
    Object.defineProperty(navigator, 'mediaSession', originalMediaSession);
  } else {
    Reflect.deleteProperty(navigator, 'mediaSession');
  }
});

describe('useMediaSession helpers', () => {
  it('returns false and no-op cleanup when navigator.mediaSession is unavailable', () => {
    Object.defineProperty(navigator, 'mediaSession', {
      configurable: true,
      value: undefined,
    });

    const synced = syncNavigatorMediaSession({
      currentTrack: sampleTrack,
      isPlaying: true,
      progressMs: 12_000,
      durationMs: 258_000,
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onNext: vi.fn(),
      onPrevious: vi.fn(),
    });
    expect(synced).toBe(false);

    const cleanup = registerMediaSessionActions({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onNext: vi.fn(),
      onPrevious: vi.fn(),
    });
    expect(() => cleanup()).not.toThrow();
  });

  it('registers handlers safely even when setActionHandler throws for unsupported actions', () => {
    const setActionHandler = vi.fn((action: string) => {
      if (action === 'seekto') {
        throw new TypeError('Unsupported action');
      }
    });
    const setPositionState = vi.fn();

    Object.defineProperty(navigator, 'mediaSession', {
      configurable: true,
      value: {
        metadata: null,
        playbackState: 'none',
        setActionHandler,
        setPositionState,
      },
    });

    const cleanup = registerMediaSessionActions({
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onNext: vi.fn(),
      onPrevious: vi.fn(),
      onSeekTo: vi.fn(),
    });
    expect(setActionHandler).toHaveBeenCalledWith('play', expect.any(Function));
    expect(setActionHandler).toHaveBeenCalledWith('seekto', expect.any(Function));

    const ok = syncNavigatorMediaSession({
      currentTrack: null,
      isPlaying: false,
      progressMs: 0,
      durationMs: 0,
      onPlay: vi.fn(),
      onPause: vi.fn(),
      onNext: vi.fn(),
      onPrevious: vi.fn(),
    });
    expect(ok).toBe(true);
    expect(navigator.mediaSession.playbackState).toBe('none');
    expect(() => cleanup()).not.toThrow();
  });
});
