import type { Track } from '@/types/track';

export interface HistoryJournalEntry {
  track: Track;
  playedAtMs: number;
}

function escapeMarkdownCell(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').trim();
}

function escapeCsvField(text: string): string {
  const cleaned = text.replace(/\r?\n/g, ' ');
  if (/[",]/.test(cleaned)) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

export function formatSetlistMarkdown(entries: HistoryJournalEntry[]): string {
  if (entries.length === 0) {
    return '# EiSync Session Setlist\n\nNo tracks played yet.';
  }

  const lines: string[] = [
    '# EiSync Session Setlist',
    '',
    '| # | Time | Artist | Title | BPM | Energy |',
    '|---|---|---|---|---|---|',
  ];

  entries.forEach((entry, idx) => {
    const time = Number.isFinite(entry.playedAtMs)
      ? new Date(entry.playedAtMs).toISOString().slice(11, 16)
      : '--:--';
    const bpm = entry.track.bpm !== null ? `${Math.round(entry.track.bpm)}` : '--';
    const energy =
      entry.track.energy !== null ? `${Math.round(entry.track.energy * 100)}%` : '--';
    lines.push(
      `| ${idx + 1} | ${time} | ${escapeMarkdownCell(entry.track.artist)} | ${escapeMarkdownCell(entry.track.title)} | ${bpm} | ${energy} |`,
    );
  });

  return lines.join('\n');
}

export function formatSetlistCsv(entries: HistoryJournalEntry[]): string {
  const header = 'Index,PlayedAt,Artist,Title,Source,BPM,Energy';
  if (entries.length === 0) {
    return header;
  }

  const rows = entries.map((entry, idx) => {
    const playedIso = Number.isFinite(entry.playedAtMs)
      ? new Date(entry.playedAtMs).toISOString()
      : '';
    const bpm = entry.track.bpm !== null ? String(Math.round(entry.track.bpm)) : '';
    const energy = entry.track.energy !== null ? entry.track.energy.toFixed(2) : '';
    return [
      String(idx + 1),
      escapeCsvField(playedIso),
      escapeCsvField(entry.track.artist),
      escapeCsvField(entry.track.title),
      escapeCsvField(entry.track.source),
      bpm,
      energy,
    ].join(',');
  });

  return [header, ...rows].join('\n');
}

export function groupHistoryByDay(
  entries: HistoryJournalEntry[],
  nowMs = Date.now(),
): Array<{ label: string; items: HistoryJournalEntry[] }> {
  const todayKey = new Date(nowMs).toDateString();
  const yesterdayKey = new Date(nowMs - 86_400_000).toDateString();
  const groups = new Map<string, HistoryJournalEntry[]>();

  for (const entry of entries) {
    const label =
      entry.playedAtMs === 0 || !Number.isFinite(entry.playedAtMs)
        ? 'Today'
        : (() => {
            const key = new Date(entry.playedAtMs).toDateString();
            return key === todayKey ? 'Today' : key === yesterdayKey ? 'Yesterday' : 'Earlier';
          })();
    const list = groups.get(label) ?? [];
    list.push(entry);
    groups.set(label, list);
  }

  const orderedLabels = ['Today', 'Yesterday', 'Earlier'];
  return orderedLabels
    .filter((label) => (groups.get(label)?.length ?? 0) > 0)
    .map((label) => ({ label, items: groups.get(label)! }));
}
