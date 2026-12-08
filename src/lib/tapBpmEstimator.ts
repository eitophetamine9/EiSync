export interface TapBpmEstimate {
  bpm: number;
  bpmMin: number;
  bpmMax: number;
}

export function estimateBpmFromTimestamps(timestampsMs: number[]): TapBpmEstimate | null {
  if (timestampsMs.length < 2) {
    return null;
  }

  const recent = timestampsMs.slice(-8);
  const intervals: number[] = [];
  for (let i = 1; i < recent.length; i += 1) {
    const delta = recent[i]! - recent[i - 1]!;
    if (delta >= 250 && delta <= 2000) {
      intervals.push(delta);
    }
  }

  if (intervals.length === 0) {
    return null;
  }

  const avgMs = intervals.reduce((sum, item) => sum + item, 0) / intervals.length;
  const rawBpm = Math.round(60_000 / avgMs);
  const bpm = Math.min(185, Math.max(55, rawBpm));
  const bpmMin = Math.max(50, bpm - 14);
  const bpmMax = Math.min(200, bpm + 14);

  return { bpm, bpmMin, bpmMax };
}
