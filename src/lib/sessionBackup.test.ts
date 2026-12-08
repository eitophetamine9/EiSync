import { describe, expect, it } from 'vitest';
import { parseSessionBackup, serializeSessionBackup } from './sessionBackup';
import type { VibePreset } from '@/types/queue';
import type { Track } from '@/types/track';

const sampleTrack: Track = {
  id: 'youtube:abc123',
  title: 'Awake',
  artist: 'Tycho',
  durationMs: 240_000,
  artworkUrl: null,
  source: 'youtube',
  sourceId: 'abc123',
  isrc: null,
  moodTags: ['Chill'],
  energy: 0.45,
  bpm: 112,
};

const samplePreset: VibePreset = {
  id: 'custom-1',
  name: 'Late Coding',
  moodFilters: ['Focus'],
  targetEnergy: 0.4,
  energyTolerance: 0.15,
  bpmMin: 90,
  bpmMax: 120,
  arcMode: 'steady',
  cooldownTracks: 2,
  isDefault: false,
};

describe('sessionBackup', () => {
  it('round-trips valid playlists, custom presets, and blocked artists', () => {
    const json = serializeSessionBackup({
      playlists: { 'My Playlist': [sampleTrack] },
      presets: [samplePreset, { ...samplePreset, id: 'def', isDefault: true }],
      blockedArtists: ['Noisy Band'],
    });

    const restored = parseSessionBackup(json);
    expect(restored).not.toBeNull();
    expect(restored?.playlists['My Playlist']).toHaveLength(1);
    expect(restored?.presets).toHaveLength(1);
    expect(restored?.presets[0]?.name).toBe('Late Coding');
    expect(restored?.blockedArtists).toEqual(['Noisy Band']);
  });

  it('rejects invalid JSON and unsupported backup versions', () => {
    expect(parseSessionBackup('{bad json')).toBeNull();
    expect(parseSessionBackup(JSON.stringify({ version: 99 }))).toBeNull();
  });

  it('sanitizes malformed tracks and duplicate blocked artists', () => {
    const raw = JSON.stringify({
      version: 1,
      playlists: {
        'Mix A': [sampleTrack, { bad: true }],
      },
      presets: [{ invalid: true }],
      blockedArtists: ['Artist A', 'Artist A', ''],
    });

    const restored = parseSessionBackup(raw);
    expect(restored?.playlists['Mix A']).toHaveLength(1);
    expect(restored?.presets).toHaveLength(0);
    expect(restored?.blockedArtists).toEqual(['Artist A']);
  });
});
