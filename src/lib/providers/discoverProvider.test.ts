import { describe, expect, it } from 'vitest';
import {
  cleanDiscoveryQuery,
  isExcludedCatalogTrack,
  isRelevantSeedMatch,
  normalizeDeezerTrack,
  normalizeItunesTrack,
} from './discoverProvider';

describe('discoverProvider normalization', () => {
  it('strips YouTube-specific tokens cleanly from search queries', () => {
    expect(cleanDiscoveryQuery('90s R&B rainy night official audio songs')).toBe(
      '90s R&B rainy night',
    );
  });

  it('normalizes iTunes items into lazy-resolved catalog tracks', () => {
    const track = normalizeItunesTrack({
      trackId: 123456,
      trackName: 'Ivy',
      artistName: 'Frank Ocean',
      trackTimeMillis: 249000,
      artworkUrl100: 'https://is1-ssl.mzstatic.com/image/100x100bb.jpg',
    });

    expect(track).not.toBeNull();
    expect(track?.id).toBe('youtube:pending:itunes:123456');
    expect(track?.source).toBe('youtube');
    expect(track?.artworkUrl).toContain('512x512bb');
    expect(track?.durationMs).toBe(249000);
  });

  it('normalizes Deezer items into lazy-resolved catalog tracks', () => {
    const track = normalizeDeezerTrack({
      id: 98765,
      title: 'Kill Bill',
      duration: 153,
      artist: { name: 'SZA' },
      album: { cover_big: 'https://cdn-images.dzcdn.net/images/cover/500x500.jpg' },
    });

    expect(track).not.toBeNull();
    expect(track?.id).toBe('youtube:pending:deezer:98765');
    expect(track?.durationMs).toBe(153_000);
    expect(track?.artist).toBe('SZA');
  });

  it('accepts matching studio tracks and rejects karaoke or mismatched covers', () => {
    const valid = normalizeItunesTrack({
      trackId: 1,
      trackName: 'Ivy',
      artistName: 'Frank Ocean',
      trackTimeMillis: 249000,
    })!;
    const karaoke = normalizeItunesTrack({
      trackId: 2,
      trackName: 'Ivy (Karaoke Version)',
      artistName: 'Karaoke Pro',
      trackTimeMillis: 249000,
    })!;
    const unrelated = normalizeItunesTrack({
      trackId: 3,
      trackName: 'Sad Clown Blues',
      artistName: 'Random Band',
      trackTimeMillis: 190000,
    })!;

    expect(isRelevantSeedMatch(valid, { title: 'Ivy', artist: 'Frank Ocean' })).toBe(true);
    expect(isExcludedCatalogTrack(karaoke)).toBe(true);
    expect(isRelevantSeedMatch(karaoke, { title: 'Ivy', artist: 'Frank Ocean' })).toBe(false);
    expect(isRelevantSeedMatch(unrelated, { title: 'Ivy', artist: 'Frank Ocean' })).toBe(false);
    expect(isExcludedCatalogTrack(valid, ['frank'])).toBe(true);
  });
});
