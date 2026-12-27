import { describe, expect, it } from 'vitest';
import {
  isValidMixtapeSlug,
  sanitizeArtworkUrl,
  sanitizeTrackList,
  sanitizeTrackPayload,
} from './validation';

describe('API payload validation & sanitization', () => {
  it('validates mixtape slugs strictly', () => {
    expect(isValidMixtapeSlug('late-night-drift-a1b2c3d4')).toBe(true);
    expect(isValidMixtapeSlug('abc')).toBe(false);
    expect(isValidMixtapeSlug('../etc/passwd')).toBe(false);
    expect(isValidMixtapeSlug('UPPERCASE-SLUG')).toBe(false);
  });

  it('blocks non-http(s) artwork URLs such as javascript: or data:', () => {
    expect(sanitizeArtworkUrl('javascript:alert(1)')).toBeNull();
    expect(sanitizeArtworkUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(sanitizeArtworkUrl('https://i.ytimg.com/vi/abc123/hqdefault.jpg')).toBe(
      'https://i.ytimg.com/vi/abc123/hqdefault.jpg',
    );
  });

  it('clamps energy, bpm, duration, and strips control characters from tracks', () => {
    const clean = sanitizeTrackPayload({
      id: 'yt:abc123',
      title: 'Midnight\u0000 Drive\nSong',
      artist: 'Neon\tSynth',
      durationMs: 215000.4,
      artworkUrl: 'javascript:evil()',
      source: 'youtube',
      sourceId: 'abc123',
      moodTags: ['Chill', 'Chill', 'Focus', 'Ambient', 'Drive', 'Heavy', 'Upbeat', 'Extra'],
      energy: 1.8,
      bpm: 999,
    });

    expect(clean).not.toBeNull();
    expect(clean?.artworkUrl).toBeNull();
    expect(clean?.energy).toBe(1);
    expect(clean?.bpm).toBe(260);
    expect(clean?.moodTags.length).toBeLessThanOrEqual(6);
    expect(clean?.title).not.toContain('\u0000');
  });

  it('deduplicates and caps track lists cleanly', () => {
    const list = sanitizeTrackList(
      [
        { id: 't1', title: 'Track One', artist: 'Artist A' },
        { id: 't1', title: 'Track One Duplicate', artist: 'Artist A' },
        { id: 't2', title: '', artist: 'Missing Title' },
        { id: 't3', title: 'Track Three', artist: 'Artist C' },
      ],
      10,
    );

    expect(list.map((t) => t.id)).toEqual(['t1', 't3']);
  });
});
