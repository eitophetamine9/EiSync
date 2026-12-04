import { describe, expect, it } from 'vitest';
import { parsePlaylistUrl } from './playlistImporter';

describe('parsePlaylistUrl', () => {
  it('parses YouTube and YouTube Music playlist URLs', () => {
    expect(
      parsePlaylistUrl('https://www.youtube.com/playlist?list=PL12345_abc-XYZ'),
    ).toEqual({
      provider: 'youtube',
      playlistId: 'PL12345_abc-XYZ',
    });

    expect(
      parsePlaylistUrl('https://music.youtube.com/playlist?list=RDCLAK5uy_n9Fbdw7e6ap'),
    ).toEqual({
      provider: 'youtube',
      playlistId: 'RDCLAK5uy_n9Fbdw7e6ap',
    });
  });

  it('parses public Spotify playlist URLs and URIs', () => {
    expect(
      parsePlaylistUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc'),
    ).toEqual({
      provider: 'spotify',
      playlistId: '37i9dQZF1DXcBWIGoYBM5M',
    });

    expect(parsePlaylistUrl('spotify:playlist:37i9dQZF1DXcBWIGoYBM5M')).toEqual({
      provider: 'spotify',
      playlistId: '37i9dQZF1DXcBWIGoYBM5M',
    });
  });

  it('returns null for unsupported or malformed URLs', () => {
    expect(parsePlaylistUrl('')).toBeNull();
    expect(parsePlaylistUrl('https://example.com/playlist/123')).toBeNull();
    expect(parsePlaylistUrl('not-a-url')).toBeNull();
  });
});
