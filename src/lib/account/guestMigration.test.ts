import { describe, expect, it } from 'vitest';
import {
  buildAccountExportDocument,
  normalizeGuestMigrationPayload,
} from './guestMigration';

describe('guest-to-account migration and export helpers', () => {
  it('deduplicates crate names case-insensitively and strips invalid tracks', () => {
    const result = normalizeGuestMigrationPayload({
      playlists: {
        'Late Night': [
          { id: 'yt:1', title: 'Track A', artist: 'Artist 1', source: 'youtube', sourceId: '1' },
          { id: 'yt:1', title: 'Track A dup', artist: 'Artist 1', source: 'youtube', sourceId: '1' },
          { id: '', title: 'Broken', artist: 'Nope' },
        ],
        'late night': [
          { id: 'yt:2', title: 'Should Skip Dup Crate', artist: 'Artist 2' },
        ],
        'Empty Crate': [],
      },
      cues: {
        'yt:1': [
          { id: 'cue-1', trackId: 'yt:1', positionMs: 12000, label: 'Drop', createdAtMs: 1 },
          { id: 'cue-1', trackId: 'yt:1', positionMs: 15000, label: 'Dup', createdAtMs: 2 },
          { id: 'cue-bad', trackId: 'yt:1', positionMs: -50, label: 'Invalid', createdAtMs: 3 },
        ],
      },
    });

    expect(result.crates).toHaveLength(1);
    expect(result.crates[0]?.name).toBe('Late Night');
    expect(result.totalTracks).toBe(1);
    expect(result.totalCues).toBe(1);
    expect(result.cues[0]?.id).toBe('cue-1');
  });

  it('formats a structured JSON export payload with deduplicated providers', () => {
    const doc = buildAccountExportDocument({
      user: { id: 'u1', email: 'dj@example.com', name: 'DJ' },
      providers: ['google', 'google', 'credential'],
      crates: {},
      history: [{ track_id: 'yt:1' }],
      cues: [],
      presets: [],
      mixtapes: [],
    });

    expect(doc.schemaVersion).toBe(1);
    expect(doc.account.providers).toEqual(['google', 'credential']);
    expect(doc.historyCount).toBe(1);
    expect(new Date(doc.exportedAt).toString()).not.toBe('Invalid Date');
  });
});
