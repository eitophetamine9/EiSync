import { describe, expect, it } from 'vitest';
import {
  clampAbLoopBounds,
  classifyYouTubeErrorCode,
  getCrossfadeSeconds,
  inferCrossfadeProfile,
  isRecoverableYouTubeError,
} from './playbackErrors';

describe('playbackErrors and crossfade boundary helpers', () => {
  it('maps every YouTube error code category accurately', () => {
    expect(classifyYouTubeErrorCode(101)).toBe('embed_restricted');
    expect(classifyYouTubeErrorCode(150)).toBe('embed_restricted');
    expect(classifyYouTubeErrorCode(100)).toBe('not_found');
    expect(classifyYouTubeErrorCode(2)).toBe('invalid_param');
    expect(classifyYouTubeErrorCode(5)).toBe('network_or_player');
    expect(classifyYouTubeErrorCode(999)).toBe('unknown');
    expect(classifyYouTubeErrorCode(undefined)).toBe('unknown');
  });

  it('detects recoverable error messages safely', () => {
    expect(isRecoverableYouTubeError('Error 101 embed disabled')).toBe(true);
    expect(isRecoverableYouTubeError('Video unavailable in your region')).toBe(true);
    expect(isRecoverableYouTubeError('Unrelated client error')).toBe(false);
    expect(isRecoverableYouTubeError(null)).toBe(false);
  });

  it('round-trips crossfade profiles and seconds', () => {
    expect(getCrossfadeSeconds('off')).toBe(0);
    expect(getCrossfadeSeconds('quick')).toBe(2);
    expect(getCrossfadeSeconds('smooth')).toBe(5);
    expect(getCrossfadeSeconds('club')).toBe(8);
    expect(inferCrossfadeProfile(0)).toBe('off');
    expect(inferCrossfadeProfile(2)).toBe('quick');
    expect(inferCrossfadeProfile(5)).toBe('smooth');
    expect(inferCrossfadeProfile(8)).toBe('club');
    expect(inferCrossfadeProfile(Number.NaN)).toBe('off');
  });

  it('clamps A-B loop bounds against short tracks without invalidating valid loops', () => {
    expect(clampAbLoopBounds({ startMs: 10_000, endMs: 25_000 }, 180_000)).toEqual({
      startMs: 10_000,
      endMs: 25_000,
    });
    expect(clampAbLoopBounds({ startMs: 10_000, endMs: 10_200 }, 60_000)).toEqual({
      startMs: 10_000,
      endMs: 11_000,
    });
    expect(clampAbLoopBounds({ startMs: 10_000, endMs: 25_000 }, 0)).toEqual({
      startMs: 10_000,
      endMs: 25_000,
    });
  });
});
