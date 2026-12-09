import type { QueuedTrack } from '@/types/queue';
import type { Track } from '@/types/track';

export type TransitionQuality = 'smooth' | 'moderate' | 'sharp';

export interface TransitionMetric {
  fromTrackId: string;
  toTrackId: string;
  bpmDelta: number | null;
  energyDelta: number | null;
  score: number;
  quality: TransitionQuality;
  label: string;
}

export function effectiveBpmDelta(bpmA: number | null, bpmB: number | null): number | null {
  if (
    bpmA === null ||
    bpmB === null ||
    !Number.isFinite(bpmA) ||
    !Number.isFinite(bpmB) ||
    bpmA <= 0 ||
    bpmB <= 0
  ) {
    return null;
  }
  const direct = Math.abs(bpmA - bpmB);
  const halfA = Math.abs(bpmA / 2 - bpmB);
  const doubleA = Math.abs(bpmA * 2 - bpmB);
  return Math.round(Math.min(direct, halfA, doubleA));
}

export function evaluateTrackTransition(from: Track, to: Track): TransitionMetric {
  const bpmDelta = effectiveBpmDelta(from.bpm, to.bpm);
  const energyDelta =
    from.energy !== null &&
    to.energy !== null &&
    Number.isFinite(from.energy) &&
    Number.isFinite(to.energy)
      ? Number(Math.abs(from.energy - to.energy).toFixed(2))
      : null;

  const bpmPenalty = bpmDelta === null ? 0.12 : Math.min(1, bpmDelta / 35) * 0.55;
  const energyPenalty = energyDelta === null ? 0.1 : Math.min(1, energyDelta / 0.5) * 0.45;
  const score = Math.round(Math.max(0, Math.min(1, 1 - bpmPenalty - energyPenalty)) * 100);

  const quality: TransitionQuality =
    score >= 76 ? 'smooth' : score >= 50 ? 'moderate' : 'sharp';
  const label =
    quality === 'smooth'
      ? 'Smooth blend'
      : quality === 'moderate'
        ? 'Tempo shift'
        : 'Sharp jump';

  return {
    fromTrackId: from.id,
    toTrackId: to.id,
    bpmDelta,
    energyDelta,
    score,
    quality,
    label,
  };
}

export function analyzeQueueTransitions(
  currentTrack: Track | null,
  queue: QueuedTrack[],
): TransitionMetric[] {
  const results: TransitionMetric[] = [];
  if (queue.length === 0) {
    return results;
  }

  let prevTrack: Track | null = currentTrack;
  for (const item of queue) {
    if (prevTrack) {
      results.push(evaluateTrackTransition(prevTrack, item.track));
    }
    prevTrack = item.track;
  }
  return results;
}
