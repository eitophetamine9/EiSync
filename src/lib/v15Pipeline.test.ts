import { describe, expect, it } from 'vitest';
import {
  buildAccountExportDocument,
  normalizeGuestMigrationPayload,
} from '@/lib/account/guestMigration';
import { analyzeCrateHealth, deduplicateCrateTracks } from '@/lib/crateHealthAnalyzer';
import {
  formatMixtapePlainTracklist,
  summarizeMixtapeTelemetry,
} from '@/lib/mixtapeHelpers';
import {
  buildDynamicQueue,
  bulkRemoveQueueSlots,
  reorderQueueSlot,
} from '@/lib/queueEngine';
import {
  reconcilePinnedSlotsAfterBulkRemove,
  reconcilePinnedSlotsAfterReorder,
} from '@/hooks/deck/useQueueActions';
import type { QueueConfig } from '@/types/queue';
import type { Track } from '@/types/track';

function makeTrack(index: number, overrides: Partial<Track> = {}): Track {
  const ytId = `vid${String(index).padStart(8, '0')}`;
  return {
    id: `youtube:${ytId}`,
    title: `Studio Signal ${index}`,
    artist: `Artist ${index % 5}`,
    durationMs: 180_000 + index * 1000,
    artworkUrl: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    source: 'youtube',
    sourceId: ytId,
    youtubeVideoId: ytId,
    isrc: null,
    moodTags: ['Late-Night', 'Focus'],
    energy: Number((0.4 + (index % 5) * 0.1).toFixed(2)),
    bpm: 100 + (index % 5) * 6,
    ...overrides,
  };
}

describe('v1.5 end-to-end crate, queue, migration, and mixtape pipeline', () => {
  it('cleans duplicates, builds queue, reorders and bulk-removes with pins intact, migrates, and exports mixtape', () => {
    const rawCrate: Track[] = [
      makeTrack(1),
      makeTrack(2),
      makeTrack(3),
      makeTrack(4),
      makeTrack(5),
      makeTrack(99, { title: 'Studio Signal 1 (Remastered 2025)', artist: 'Artist 1' }),
    ];

    const health = analyzeCrateHealth(rawCrate);
    expect(health.isHealthy).toBe(false);
    expect(health.duplicateIds).toHaveLength(1);

    const { cleaned, removedTracks } = deduplicateCrateTracks(rawCrate);
    expect(cleaned).toHaveLength(5);
    expect(removedTracks).toHaveLength(1);

    const config: QueueConfig = {
      moodFilters: ['Late-Night'],
      targetEnergy: 0.6,
      energyTolerance: 0.3,
      bpmRange: { min: 90, max: 140 },
      arcMode: 'steady',
      cooldownTracks: 0,
    };

    const queue = buildDynamicQueue({ candidates: cleaned, config });
    expect(queue).toHaveLength(5);

    const pinned = [{ index: 2, trackId: queue[2]!.track.id }];
    const reordered = reorderQueueSlot(queue, 4, 0);
    const pinsAfterReorder = reconcilePinnedSlotsAfterReorder(pinned, 4, 0, queue.length);
    expect(pinsAfterReorder[0]?.index).toBe(3);
    expect(reordered[3]?.track.id).toBe(pinned[0]?.trackId);

    const { nextQueue, removed } = bulkRemoveQueueSlots(reordered, [0, 1]);
    const pinsAfterBulk = reconcilePinnedSlotsAfterBulkRemove(
      pinsAfterReorder,
      new Set([0, 1]),
    );
    expect(removed).toHaveLength(2);
    expect(pinsAfterBulk[0]?.index).toBe(1);
    expect(nextQueue[1]?.track.id).toBe(pinned[0]?.trackId);

    const migrated = normalizeGuestMigrationPayload({
      playlists: { 'Cleaned Set': nextQueue.map((q) => q.track) },
      cues: {
        [nextQueue[0]!.track.id]: [
          {
            id: 'cue-drop',
            trackId: nextQueue[0]!.track.id,
            positionMs: 42_000,
            label: 'Drop',
            createdAtMs: 1,
          },
        ],
      },
    });
    expect(migrated.totalTracks).toBe(3);
    expect(migrated.totalCues).toBe(1);

    const telemetry = summarizeMixtapeTelemetry(nextQueue.map((q) => q.track));
    expect(telemetry.trackCount).toBe(3);
    expect(telemetry.avgBpm).toBeGreaterThan(95);

    const plain = formatMixtapePlainTracklist('Cleaned Set', nextQueue.map((q) => q.track));
    expect(plain).toContain('01.');

    const exported = buildAccountExportDocument({
      user: { id: 'u-15', email: 'studio@eisync.app', name: 'Studio' },
      providers: ['google'],
      crates: { 'Cleaned Set': nextQueue.map((q) => q.track) },
      history: [],
      cues: migrated.cues,
      presets: [],
      mixtapes: [{ slug: 'cleaned-set-a1b2c3d4', title: 'Cleaned Set' }],
    });
    expect(exported.schemaVersion).toBe(1);
    expect(exported.crates['Cleaned Set']).toHaveLength(3);
  });
});
