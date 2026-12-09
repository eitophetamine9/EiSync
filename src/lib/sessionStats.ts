import type { BehaviorSignal } from '@/types/queue';
import type { Track } from '@/types/track';

export interface RankedCount {
  label: string;
  count: number;
}

export interface SessionStatsSummary {
  tracksPlayed: number;
  totalListeningMinutes: number;
  dayStreak: number;
  likesCount: number;
  skipsCount: number;
  avgEnergy: number | null;
  avgBpm: number | null;
  topMoods: RankedCount[];
  topArtists: RankedCount[];
}

export function computeDayStreak(timestampsMs: number[], nowMs = Date.now()): number {
  const dayKeys = new Set<number>();
  const dayMs = 86_400_000;
  for (const ts of timestampsMs) {
    if (Number.isFinite(ts) && ts > 0) {
      dayKeys.add(Math.floor(ts / dayMs));
    }
  }
  if (dayKeys.size === 0) {
    return 0;
  }

  let cursor = Math.floor(nowMs / dayMs);
  if (!dayKeys.has(cursor) && dayKeys.has(cursor - 1)) {
    cursor -= 1;
  }

  let streak = 0;
  while (dayKeys.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

export function computeSessionStats(
  history: Track[],
  currentTrack: Track | null,
  signals: BehaviorSignal[],
  journalTimestampsMs: number[] = [],
  nowMs = Date.now(),
): SessionStatsSummary {
  const playedTracks = currentTrack ? [...history, currentTrack] : [...history];
  const moodCounts = new Map<string, number>();
  const artistCounts = new Map<string, number>();

  let energySum = 0;
  let energySamples = 0;
  let bpmSum = 0;
  let bpmSamples = 0;
  let totalDurationMs = 0;

  for (const track of playedTracks) {
    if (Number.isFinite(track.durationMs) && track.durationMs > 0) {
      totalDurationMs += track.durationMs;
    }
    if (track.energy !== null && Number.isFinite(track.energy)) {
      energySum += track.energy;
      energySamples += 1;
    }
    if (track.bpm !== null && Number.isFinite(track.bpm)) {
      bpmSum += track.bpm;
      bpmSamples += 1;
    }
    const artist = track.artist.trim();
    if (artist) {
      artistCounts.set(artist, (artistCounts.get(artist) ?? 0) + 1);
    }
    for (const mood of track.moodTags) {
      const cleaned = mood.trim();
      if (cleaned) {
        moodCounts.set(cleaned, (moodCounts.get(cleaned) ?? 0) + 1);
      }
    }
  }

  let likesCount = 0;
  let skipsCount = 0;
  for (const signal of signals) {
    if (signal.kind === 'liked') {
      likesCount += 1;
    } else if (signal.kind === 'skipped_early') {
      skipsCount += 1;
    }
  }

  const sortRanked = (map: Map<string, number>, limit: number): RankedCount[] =>
    Array.from(map.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, limit);

  return {
    tracksPlayed: playedTracks.length,
    totalListeningMinutes: Math.round(totalDurationMs / 60_000),
    dayStreak:
      journalTimestampsMs.length > 0
        ? computeDayStreak(journalTimestampsMs, nowMs)
        : playedTracks.length > 0
          ? 1
          : 0,
    likesCount,
    skipsCount,
    avgEnergy: energySamples > 0 ? Number((energySum / energySamples).toFixed(2)) : null,
    avgBpm: bpmSamples > 0 ? Math.round(bpmSum / bpmSamples) : null,
    topMoods: sortRanked(moodCounts, 4),
    topArtists: sortRanked(artistCounts, 4),
  };
}
