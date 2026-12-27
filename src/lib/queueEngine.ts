import { passesListeningGuardrails } from '@/lib/listeningRules';
import { effectiveBpmDelta } from '@/lib/transitionAnalyzer';
import type {
  ArcMode,
  BehaviorSignal,
  PinnedQueueSlot,
  QueuedTrack,
  QueueConfig,
  ScoreBreakdown,
} from '@/types/queue';
import type { MoodTag, Track } from '@/types/track';

export interface QueueBuildInput {
  candidates: Track[];
  config: QueueConfig;
  recentHistory?: Track[];
  currentTrack?: Track | null;
  behaviorSignals?: BehaviorSignal[];
  excludedVideoIds?: ReadonlySet<string>;
  blockedArtists?: ReadonlySet<string>;
  pinnedSlots?: PinnedQueueSlot[];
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

export function normalizeCanonicalTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\s*[\(\[][^\)\]]*(remaster|live|radio edit|deluxe|official|lyric|audio|video|version|edit|acoustic|mono|stereo)[^\)\]]*[\)\]]/gi, '')
    .replace(/\s*-\s*(remaster(ed)?(\s+\d{4})?|live.*|radio edit|deluxe.*|single version|acoustic.*|official.*)$/i, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function canonicalTrackKey(track: Track): string {
  const artist = normalizeArtist(track.artist);
  const title = normalizeCanonicalTitle(track.title);
  return title ? `${artist}::${title}` : track.id;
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

function computeAdaptedTargetEnergy(
  baseEnergy: number,
  behaviorSignals: BehaviorSignal[],
): number {
  if (behaviorSignals.length === 0) {
    return baseEnergy;
  }

  let delta = 0;
  for (const signal of behaviorSignals.slice(-8)) {
    if (signal.kind === 'skipped_early' && signal.energy !== null) {
      if (signal.energy >= baseEnergy) {
        delta -= 0.06;
      } else {
        delta += 0.03;
      }
    } else if (signal.kind === 'replayed' && signal.energy !== null) {
      delta += (signal.energy - baseEnergy) * 0.12;
    }
  }

  return clamp(baseEnergy + clamp(delta, -0.22, 0.22), 0.05, 0.95);
}

function scoreBehaviorAdjustment(
  candidate: Track,
  behaviorSignals: BehaviorSignal[],
): { delta: number; label: string | null } {
  if (behaviorSignals.length === 0) {
    return { delta: 0, label: null };
  }

  const candidateArtist = normalizeArtist(candidate.artist);
  const candidateMoods = new Set(candidate.moodTags.map(normalizeTag));
  let delta = 0;
  let positiveBoost = false;

  for (const signal of behaviorSignals.slice(-10)) {
    if (signal.kind === 'skipped_early') {
      if (signal.trackId === candidate.id) {
        delta -= 0.45;
      } else if (candidateArtist && normalizeArtist(signal.artist) === candidateArtist) {
        delta -= 0.24;
      } else if (
        signal.energy !== null &&
        candidate.energy !== null &&
        signal.energy >= 0.65 &&
        candidate.energy >= signal.energy - 0.08
      ) {
        delta -= 0.14;
      }
    } else if (signal.kind === 'liked') {
      if (signal.trackId === candidate.id) {
        delta += 0.18;
        positiveBoost = true;
      } else if (candidateArtist && normalizeArtist(signal.artist) === candidateArtist) {
        delta += 0.08;
        positiveBoost = true;
      }
    } else if (signal.kind === 'disliked') {
      if (signal.trackId === candidate.id) {
        delta -= 0.65;
      } else if (candidateArtist && normalizeArtist(signal.artist) === candidateArtist) {
        delta -= 0.25;
      }
    } else if (signal.kind === 'completed' || signal.kind === 'replayed') {
      const overlap = signal.moodTags.filter((mood) =>
        candidateMoods.has(normalizeTag(mood)),
      ).length;
      if (overlap > 0) {
        delta += signal.kind === 'replayed' ? 0.09 : 0.05;
        positiveBoost = true;
      }
    }
  }

  return {
    delta: clamp(delta, -0.75, 0.24),
    label: positiveBoost && delta > 0.04 ? 'Taste affinity' : null,
  };
}

function scoreMoodMatch(
  trackMoods: MoodTag[],
  requiredMoods: MoodTag[],
): {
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
  behaviorLabel: string | null,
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

  if (behaviorLabel) {
    reasons.push(behaviorLabel);
  }

  return reasons.length > 0 ? reasons : ['Catalog match'];
}

function isInCooldown(track: Track, windowTracks: Track[]): boolean {
  const candidateArtist = normalizeArtist(track.artist);
  return windowTracks.some(
    (recent) =>
      recent.id === track.id ||
      (candidateArtist.length > 0 && normalizeArtist(recent.artist) === candidateArtist),
  );
}

function isPlayableCandidate(
  track: Track,
  currentTrack: Track | null,
  excludedVideoIds?: ReadonlySet<string>,
  blockedArtistSet?: ReadonlySet<string>,
): boolean {
  if (track.id === currentTrack?.id) {
    return false;
  }
  if (currentTrack && canonicalTrackKey(track) === canonicalTrackKey(currentTrack)) {
    return false;
  }
  if (track.embeddable === false) {
    return false;
  }
  if (track.source === 'youtube' && excludedVideoIds?.has(track.sourceId)) {
    return false;
  }
  const normalizedArtist = normalizeArtist(track.artist);
  if (normalizedArtist && blockedArtistSet?.has(normalizedArtist)) {
    return false;
  }
  return true;
}

export function buildDynamicQueue(input: QueueBuildInput): QueuedTrack[] {
  const {
    candidates,
    config,
    recentHistory = [],
    currentTrack = null,
    behaviorSignals = [],
    excludedVideoIds,
    blockedArtists,
    pinnedSlots = [],
  } = input;

  if (candidates.length === 0) {
    return [];
  }

  const combinedBlocked = new Set<string>();
  if (blockedArtists) {
    for (const artist of blockedArtists) {
      const normalized = normalizeArtist(artist);
      if (normalized) {
        combinedBlocked.add(normalized);
      }
    }
  }
  for (const signal of behaviorSignals) {
    if (signal.kind === 'blocked_artist') {
      const normalized = normalizeArtist(signal.artist);
      if (normalized) {
        combinedBlocked.add(normalized);
      }
    }
  }

  const seenCanonicalKeys = new Set<string>();
  const remaining: Track[] = [];
  for (const track of candidates) {
    if (!isPlayableCandidate(track, currentTrack, excludedVideoIds, combinedBlocked)) {
      continue;
    }
    if (!passesListeningGuardrails(track, config.guardrails)) {
      continue;
    }
    const key = canonicalTrackKey(track);
    if (seenCanonicalKeys.has(key)) {
      continue;
    }
    seenCanonicalKeys.add(key);
    remaining.push(track);
  }
  if (remaining.length === 0) {
    return [];
  }

  const maxLength = Math.min(config.maxQueueLength ?? DEFAULT_MAX_QUEUE, remaining.length);
  const seededHistory: Track[] = [
    ...recentHistory,
    ...(currentTrack ? [currentTrack] : []),
  ];
  const adaptedTargetEnergy = computeAdaptedTargetEnergy(config.targetEnergy, behaviorSignals);

  const pinnedBySlot = new Map<number, Track>();
  const pinnedTrackIdSet = new Set<string>();
  const sortedPins = [...pinnedSlots].sort((a, b) => a.index - b.index);
  for (const pin of sortedPins) {
    if (!pin.trackId || pinnedTrackIdSet.has(pin.trackId)) {
      continue;
    }
    const foundIdx = remaining.findIndex((item) => item.id === pin.trackId);
    if (foundIdx === -1) {
      continue;
    }
    let targetSlot = clamp(Math.floor(pin.index), 0, Math.max(0, maxLength - 1));
    while (pinnedBySlot.has(targetSlot) && targetSlot < maxLength - 1) {
      targetSlot += 1;
    }
    if (pinnedBySlot.has(targetSlot)) {
      continue;
    }
    const [pinnedTrack] = remaining.splice(foundIdx, 1);
    if (pinnedTrack) {
      pinnedBySlot.set(targetSlot, pinnedTrack);
      pinnedTrackIdSet.add(pinnedTrack.id);
    }
  }

  const queue: QueuedTrack[] = [];

  for (let slotIndex = 0; slotIndex < maxLength; slotIndex++) {
    const slotTargetEnergy = computeTargetEnergyForSlot(
      slotIndex,
      maxLength,
      adaptedTargetEnergy,
      config.arcMode,
    );

    const pinnedTrack = pinnedBySlot.get(slotIndex);
    if (pinnedTrack) {
      const moodResult = scoreMoodMatch(pinnedTrack.moodTags, config.moodFilters);
      const energyScore = scoreEnergyFit(
        pinnedTrack.energy,
        slotTargetEnergy,
        config.energyTolerance,
      );
      const bpmScore = scoreBpmFit(pinnedTrack.bpm, config.bpmRange.min, config.bpmRange.max);
      const behaviorAdjustment = scoreBehaviorAdjustment(pinnedTrack, behaviorSignals);
      const rawScore =
        moodResult.score * WEIGHTS.mood +
        energyScore * WEIGHTS.energy +
        bpmScore * WEIGHTS.bpm +
        behaviorAdjustment.delta;
      const finalScore = Number(clamp(rawScore, 0, 1).toFixed(4));
      const reasons = [
        'Pinned slot',
        ...buildMatchReasons(
          moodResult.matched,
          pinnedTrack,
          slotTargetEnergy,
          config,
          behaviorAdjustment.label,
        ),
      ];
      queue.push({
        track: pinnedTrack,
        score: finalScore,
        targetEnergyAtSlot: Number(slotTargetEnergy.toFixed(3)),
        matchReasons: reasons,
        matchSummary: `Matched: ${reasons.join(' • ')}`,
        scoreBreakdown: {
          mood: Math.round(moodResult.score * 100),
          energy: Math.round(energyScore * 100),
          bpm: Math.round(bpmScore * 100),
          taste: Math.round(behaviorAdjustment.delta * 100),
        },
        pinned: true,
      });
      continue;
    }

    if (remaining.length === 0) {
      break;
    }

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
      scoreBreakdown: ScoreBreakdown;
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
      const behaviorAdjustment = scoreBehaviorAdjustment(candidate, behaviorSignals);

      const previousTrack =
        queue.length > 0 ? queue[queue.length - 1]?.track ?? null : currentTrack;
      let flowDelta = 0;
      if (config.guardrails?.djFlowLock && previousTrack) {
        const bpmJump = effectiveBpmDelta(previousTrack.bpm, candidate.bpm);
        if (bpmJump !== null) {
          if (bpmJump <= 8) {
            flowDelta = 0.14;
          } else {
            flowDelta = -Math.min(0.28, ((bpmJump - 8) / 30) * 0.28);
          }
        }
      }

      const rawScore =
        moodResult.score * WEIGHTS.mood +
        energyScore * WEIGHTS.energy +
        bpmScore * WEIGHTS.bpm +
        behaviorAdjustment.delta +
        flowDelta;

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
          reasons: buildMatchReasons(
            moodResult.matched,
            candidate,
            slotTargetEnergy,
            config,
            behaviorAdjustment.label,
          ),
          scoreBreakdown: {
            mood: Math.round(moodResult.score * 100),
            energy: Math.round(energyScore * 100),
            bpm: Math.round(bpmScore * 100),
            taste: Math.round(behaviorAdjustment.delta * 100),
          },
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
      scoreBreakdown: bestEntry.scoreBreakdown,
    });
  }

  return queue;
}

export function reorderQueueSlot(
  queue: QueuedTrack[],
  fromIndex: number,
  toIndex: number,
): QueuedTrack[] {
  if (
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(toIndex) ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= queue.length ||
    toIndex >= queue.length ||
    fromIndex === toIndex
  ) {
    return queue;
  }

  const next = [...queue];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) {
    return queue;
  }
  next.splice(toIndex, 0, moved);
  return next;
}

export function bulkRemoveQueueSlots(
  queue: QueuedTrack[],
  indices: Iterable<number>,
): { nextQueue: QueuedTrack[]; removed: QueuedTrack[] } {
  const indexSet = new Set<number>();
  for (const idx of indices) {
    if (Number.isInteger(idx) && idx >= 0 && idx < queue.length) {
      indexSet.add(idx);
    }
  }
  if (indexSet.size === 0) {
    return { nextQueue: queue, removed: [] };
  }

  const nextQueue: QueuedTrack[] = [];
  const removed: QueuedTrack[] = [];
  queue.forEach((item, idx) => {
    if (indexSet.has(idx)) {
      removed.push(item);
    } else {
      nextQueue.push(item);
    }
  });
  return { nextQueue, removed };
}
