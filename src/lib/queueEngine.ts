import type { ArcMode, QueuedTrack, QueueConfig } from '@/types/queue';
import type { MoodTag, Track } from '@/types/track';

export interface QueueBuildInput {
  candidates: Track[];
  config: QueueConfig;
  recentHistory?: Track[];
  currentTrack?: Track | null;
}

const WEIGHTS = {
  mood: 0.42,
  energy: 0.35,
  bpm: 0.23,
} as const;

const DEFAULT_MAX_QUEUE = 25;
const ARC_MAX_DELTA = 0.28;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase();
}

function normalizeArtist(artist: string): string {
  return artist.trim().toLowerCase();
}

export function computeTargetEnergyForSlot(
  slotIndex: number,
  totalSlots: number,
  targetEnergy: number,
  arcMode: ArcMode,
): number {
  if (totalSlots <= 1 || arcMode === 'steady') {
    return clamp(targetEnergy, 0, 1);
  }

  const progress = slotIndex / (totalSlots - 1);
  if (arcMode === 'ramp_up') {
    const start = clamp(targetEnergy - ARC_MAX_DELTA * 0.65, 0.05, 0.95);
    const end = clamp(targetEnergy + ARC_MAX_DELTA * 0.65, 0.05, 1.0);
    return clamp(start + (end - start) * progress, 0, 1);
  }

  const start = clamp(targetEnergy + ARC_MAX_DELTA * 0.65, 0.05, 1.0);
  const end = clamp(targetEnergy - ARC_MAX_DELTA * 0.65, 0.05, 0.95);
  return clamp(start + (end - start) * progress, 0, 1);
}

function scoreMoodMatch(trackMoods: MoodTag[], requiredMoods: MoodTag[]): {
  score: number;
  matched: MoodTag[];
} {
  if (requiredMoods.length === 0) {
    return { score: 1, matched: [] };
  }

  const normalizedTrack = new Set(trackMoods.map(normalizeTag));
  const matched = requiredMoods.filter((mood) => normalizedTrack.has(normalizeTag(mood)));
  return {
    score: matched.length / requiredMoods.length,
    matched,
  };
}

function scoreEnergyFit(
  trackEnergy: number | null,
  slotTargetEnergy: number,
  tolerance: number,
): number {
  if (trackEnergy === null) {
    return 0.45;
  }
  const distance = Math.abs(trackEnergy - slotTargetEnergy);
  const effectiveBand = Math.max(tolerance, 0.08);
  if (distance <= effectiveBand) {
    return 1 - (distance / effectiveBand) * 0.25;
  }
  return clamp(1 - distance / (effectiveBand * 2.5), 0, 0.75);
}

function scoreBpmFit(trackBpm: number | null, minBpm: number, maxBpm: number): number {
  if (trackBpm === null) {
    return 0.5;
  }
  if (trackBpm >= minBpm && trackBpm <= maxBpm) {
    return 1;
  }
  const distance = trackBpm < minBpm ? minBpm - trackBpm : trackBpm - maxBpm;
  return clamp(1 - distance / 40, 0, 0.9);
}

function buildMatchReasons(
  matchedMoods: MoodTag[],
  track: Track,
  slotTargetEnergy: number,
  config: QueueConfig,
): string[] {
  const reasons: string[] = [];

  if (matchedMoods.length > 0) {
    reasons.push(matchedMoods.slice(0, 2).join(' + '));
  } else if (config.moodFilters.length === 0) {
    reasons.push('Open mood');
  }

  if (track.energy !== null) {
    const delta = Math.abs(track.energy - slotTargetEnergy);
    if (config.arcMode === 'ramp_up') {
      reasons.push(delta <= 0.14 ? 'Smooth ramp step' : 'Energy lift');
    } else if (config.arcMode === 'wind_down') {
      reasons.push(delta <= 0.14 ? 'Gentle step down' : 'Cool-down shift');
    } else if (delta <= config.energyTolerance) {
      reasons.push('Locked energy');
    }
  }

  if (
    track.bpm !== null &&
    track.bpm >= config.bpmRange.min &&
    track.bpm <= config.bpmRange.max
  ) {
    reasons.push(`${Math.round(track.bpm)} BPM`);
  }

  return reasons.length > 0 ? reasons : ['Catalog match'];
}

function isInCooldown(
  track: Track,
  windowTracks: Track[],
): boolean {
  const candidateArtist = normalizeArtist(track.artist);
  return windowTracks.some(
    (recent) =>
      recent.id === track.id ||
      (candidateArtist.length > 0 && normalizeArtist(recent.artist) === candidateArtist),
  );
}

/**
 * Deterministically ranks and sequences candidate tracks according to mood filters,
 * energy/BPM targets, session arc mode, and artist/track cooldown rules.
 */
export function buildDynamicQueue(input: QueueBuildInput): QueuedTrack[] {
  const { candidates, config, recentHistory = [], currentTrack = null } = input;
  if (candidates.length === 0) {
    return [];
  }

  const maxLength = Math.min(config.maxQueueLength ?? DEFAULT_MAX_QUEUE, candidates.length);
  const remaining = candidates.filter((track) => track.id !== currentTrack?.id);
  const seededHistory: Track[] = [
    ...recentHistory,
    ...(currentTrack ? [currentTrack] : []),
  ];

  const queue: QueuedTrack[] = [];

  for (let slotIndex = 0; slotIndex < maxLength && remaining.length > 0; slotIndex++) {
    const slotTargetEnergy = computeTargetEnergyForSlot(
      slotIndex,
      maxLength,
      config.targetEnergy,
      config.arcMode,
    );

    const cooldownWindow = [
      ...seededHistory,
      ...queue.map((item) => item.track),
    ].slice(-Math.max(0, config.cooldownTracks));

    const eligiblePool =
      config.cooldownTracks > 0
        ? remaining.filter((track) => !isInCooldown(track, cooldownWindow))
        : remaining;

    const pool = eligiblePool.length > 0 ? eligiblePool : remaining;

    let bestEntry: {
      track: Track;
      score: number;
      reasons: string[];
      poolIndex: number;
    } | null = null;

    for (const candidate of pool) {
      const moodResult = scoreMoodMatch(candidate.moodTags, config.moodFilters);
      const energyScore = scoreEnergyFit(
        candidate.energy,
        slotTargetEnergy,
        config.energyTolerance,
      );
      const bpmScore = scoreBpmFit(
        candidate.bpm,
        config.bpmRange.min,
        config.bpmRange.max,
      );

      const rawScore =
        moodResult.score * WEIGHTS.mood +
        energyScore * WEIGHTS.energy +
        bpmScore * WEIGHTS.bpm;

      const cooldownPenalty = eligiblePool.length === 0 && config.cooldownTracks > 0 ? 0.35 : 0;
      const finalScore = Number(clamp(rawScore - cooldownPenalty, 0, 1).toFixed(4));

      const shouldReplace =
        bestEntry === null ||
        finalScore > bestEntry.score ||
        (finalScore === bestEntry.score &&
          candidate.id.localeCompare(bestEntry.track.id) < 0);

      if (shouldReplace) {
        bestEntry = {
          track: candidate,
          score: finalScore,
          reasons: buildMatchReasons(moodResult.matched, candidate, slotTargetEnergy, config),
          poolIndex: remaining.findIndex((item) => item.id === candidate.id),
        };
      }
    }

    if (!bestEntry || bestEntry.poolIndex === -1) {
      break;
    }

    remaining.splice(bestEntry.poolIndex, 1);

    queue.push({
      track: bestEntry.track,
      score: bestEntry.score,
      targetEnergyAtSlot: Number(slotTargetEnergy.toFixed(3)),
      matchReasons: bestEntry.reasons,
      matchSummary: `Matched: ${bestEntry.reasons.join(' • ')}`,
    });
  }

  return queue;
}
