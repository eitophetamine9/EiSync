import type { TrackCuePoint } from '@/types/track';

const MAX_CUES_PER_TRACK = 12;

export function formatCueTimestamp(positionMs: number): string {
  const safeMs = Number.isFinite(positionMs) ? Math.max(0, Math.floor(positionMs)) : 0;
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function sanitizeCueLabel(rawLabel: string): string {
  const cleaned = rawLabel.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
  return cleaned || 'Cue';
}

export function upsertTrackCue(
  existing: TrackCuePoint[],
  trackId: string,
  positionMs: number,
  label: string,
  durationMs?: number,
): TrackCuePoint[] {
  if (!trackId || !Number.isFinite(positionMs)) {
    return existing;
  }
  const upperBound =
    durationMs && Number.isFinite(durationMs) && durationMs > 0 ? durationMs : 36_000_000;
  const clampedMs = Math.min(upperBound, Math.max(0, Math.round(positionMs)));
  const cleanedLabel = sanitizeCueLabel(label);

  const nearDuplicate = existing.find(
    (cue) => cue.trackId === trackId && Math.abs(cue.positionMs - clampedMs) < 1000,
  );
  if (nearDuplicate) {
    return existing
      .map((cue) =>
        cue.id === nearDuplicate.id
          ? { ...cue, positionMs: clampedMs, label: cleanedLabel }
          : cue,
      )
      .sort((a, b) => a.positionMs - b.positionMs);
  }

  const nextCue: TrackCuePoint = {
    id: `cue-${Date.now()}-${Math.round(clampedMs)}`,
    trackId,
    positionMs: clampedMs,
    label: cleanedLabel,
    createdAtMs: Date.now(),
  };

  return [...existing, nextCue]
    .sort((a, b) => a.positionMs - b.positionMs)
    .slice(0, MAX_CUES_PER_TRACK);
}

export function parseStoredCuesMap(raw: string | null): Record<string, TrackCuePoint[]> {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }
    const result: Record<string, TrackCuePoint[]> = {};
    for (const [trackId, list] of Object.entries(parsed as Record<string, unknown>)) {
      if (!trackId || !Array.isArray(list)) {
        continue;
      }
      const valid = list
        .filter(
          (item): item is TrackCuePoint =>
            Boolean(item) &&
            typeof (item as TrackCuePoint).id === 'string' &&
            typeof (item as TrackCuePoint).positionMs === 'number' &&
            Number.isFinite((item as TrackCuePoint).positionMs) &&
            typeof (item as TrackCuePoint).label === 'string',
        )
        .sort((a, b) => a.positionMs - b.positionMs)
        .slice(0, MAX_CUES_PER_TRACK);
      if (valid.length > 0) {
        result[trackId] = valid;
      }
    }
    return result;
  } catch {
    return {};
  }
}
