import type { Track } from '@/types/track';

export interface MixtapeTelemetrySummary {
  trackCount: number;
  totalDurationMs: number;
  avgBpm: number | null;
  avgEnergyPct: number | null;
}

export function summarizeMixtapeTelemetry(tracks: Track[]): MixtapeTelemetrySummary {
  let totalDurationMs = 0;
  let bpmSum = 0;
  let bpmCount = 0;
  let energySum = 0;
  let energyCount = 0;

  for (const track of tracks) {
    if (Number.isFinite(track.durationMs) && track.durationMs > 0) {
      totalDurationMs += track.durationMs;
    }
    if (typeof track.bpm === 'number' && Number.isFinite(track.bpm) && track.bpm > 0) {
      bpmSum += track.bpm;
      bpmCount += 1;
    }
    if (typeof track.energy === 'number' && Number.isFinite(track.energy)) {
      energySum += track.energy;
      energyCount += 1;
    }
  }

  return {
    trackCount: tracks.length,
    totalDurationMs,
    avgBpm: bpmCount > 0 ? Math.round(bpmSum / bpmCount) : null,
    avgEnergyPct: energyCount > 0 ? Math.round((energySum / energyCount) * 100) : null,
  };
}

export function formatMixtapePlainTracklist(title: string, tracks: Track[]): string {
  const header = `${title} (${tracks.length} tracks)`;
  const lines = tracks.map(
    (track, index) => `${String(index + 1).padStart(2, '0')}. ${track.artist} - ${track.title}`,
  );
  return [header, '', ...lines].join('\n');
}

export function extractPlayableYouTubeId(track: Track): string | null {
  const candidate = track.youtubeVideoId ?? (track.source === 'youtube' ? track.sourceId : null);
  if (!candidate) {
    return null;
  }
  const trimmed = candidate.trim();
  return /^[A-Za-z0-9_-]{11}$/.test(trimmed) ? trimmed : null;
}
