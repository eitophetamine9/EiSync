import { describe, expect, it } from 'vitest';
import { upsertTrackCue } from './cueStore';
import { buildDynamicQueue } from './queueEngine';
import { analyzeQueueTransitions } from './transitionAnalyzer';
import type { QueueConfig } from '@/types/queue';
import type { Track } from '@/types/track';

function buildStressCatalog(count: number): Track[] {
  return Array.from({ length: count }, (_, idx) => {
    const isLive = idx % 17 === 0;
    const isLong = idx % 23 === 0;
    const isBlocked = idx % 19 === 0;
    const hasNullMeta = idx % 29 === 0;
    return {
      id: `yt:stress-${idx}`,
      title: isLive ? `Track ${idx} (Live at Arena)` : `Track ${idx}`,
      artist: isBlocked ? 'Blocked DJ' : `Artist ${idx % 40}`,
      durationMs: isLong ? 15 * 60_000 : 200_000,
      artworkUrl: null,
      source: 'youtube',
      sourceId: `stress-${idx}`,
      isrc: null,
      moodTags: idx % 2 === 0 ? ['Focus', 'Late-Night'] : ['Chill'],
      energy: hasNullMeta ? null : Number(((idx % 10) * 0.08 + 0.15).toFixed(2)),
      bpm: hasNullMeta ? null : 85 + (idx % 60),
    };
  });
}

describe('v1.4 200-track stress pipeline with pins, guardrails, DJ Flow Lock, cues, and transitions', () => {
  it('builds a clean 25-slot queue from 200 mixed tracks without violating pins, blocks, or guardrails', () => {
    const candidates = buildStressCatalog(200);
    const current = candidates[1]!;
    const pinnedCandidate = candidates[5]!;

    const config: QueueConfig = {
      moodFilters: ['Focus'],
      targetEnergy: 0.55,
      energyTolerance: 0.18,
      bpmRange: { min: 90, max: 135 },
      arcMode: 'ramp_up',
      cooldownTracks: 2,
      maxQueueLength: 25,
      guardrails: {
        maxDurationMin: 10,
        excludeLive: true,
        excludeRemix: true,
        djFlowLock: true,
      },
    };

    const queue = buildDynamicQueue({
      candidates,
      config,
      currentTrack: current,
      blockedArtists: new Set(['blocked dj']),
      pinnedSlots: [{ trackId: pinnedCandidate.id, index: 0 }],
    });

    expect(queue).toHaveLength(25);
    expect(queue[0]?.track.id).toBe(pinnedCandidate.id);
    expect(queue[0]?.pinned).toBe(true);
    expect(queue.every((item) => item.track.artist !== 'Blocked DJ')).toBe(true);
    expect(queue.every((item) => item.track.durationMs <= 10 * 60_000)).toBe(true);
    expect(queue.every((item) => !item.track.title.includes('(Live'))).toBe(true);

    const transitions = analyzeQueueTransitions(current, queue);
    expect(transitions).toHaveLength(25);
    expect(transitions.every((t) => t.score >= 0 && t.score <= 100)).toBe(true);

    const cues = upsertTrackCue([], current.id, 42_000, 'Drop', current.durationMs);
    expect(cues).toHaveLength(1);
    expect(cues[0]?.positionMs).toBe(42_000);
  });
});
