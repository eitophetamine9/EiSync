export interface SyncedLyricLine {
  timeMs: number;
  text: string;
}

const TIMESTAMP_TAG_REGEX = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;

export function parseSyncedLrc(rawLrc: string | null | undefined): SyncedLyricLine[] {
  if (!rawLrc || !rawLrc.trim()) {
    return [];
  }

  const lines: SyncedLyricLine[] = [];
  const rawRows = rawLrc.split(/\r?\n/);

  for (const rawRow of rawRows) {
    const timestamps: number[] = [];
    TIMESTAMP_TAG_REGEX.lastIndex = 0;
    let match = TIMESTAMP_TAG_REGEX.exec(rawRow);
    while (match !== null) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fractionRaw = match[3] ?? '0';
      if (Number.isFinite(minutes) && Number.isFinite(seconds) && seconds < 60) {
        const msPart =
          fractionRaw.length === 1
            ? Number(fractionRaw) * 100
            : fractionRaw.length === 2
              ? Number(fractionRaw) * 10
              : Number(fractionRaw.slice(0, 3));
        timestamps.push(minutes * 60_000 + seconds * 1000 + (Number.isFinite(msPart) ? msPart : 0));
      }
      match = TIMESTAMP_TAG_REGEX.exec(rawRow);
    }

    if (timestamps.length === 0) {
      continue;
    }

    const text = rawRow.replace(TIMESTAMP_TAG_REGEX, '').trim();
    if (!text) {
      continue;
    }

    for (const timeMs of timestamps) {
      lines.push({ timeMs, text });
    }
  }

  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

export function findActiveLyricIndex(lines: SyncedLyricLine[], progressMs: number): number {
  if (lines.length === 0 || !Number.isFinite(progressMs) || progressMs < lines[0]!.timeMs) {
    return -1;
  }

  let low = 0;
  let high = lines.length - 1;
  let answer = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    const item = lines[mid]!;
    if (item.timeMs <= progressMs) {
      answer = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return answer;
}
