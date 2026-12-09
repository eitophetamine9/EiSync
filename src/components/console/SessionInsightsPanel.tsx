'use client';

import { useMemo, useRef, useState } from 'react';
import { BarChart3, Download, Upload } from 'lucide-react';
import {
  parseSessionBackup,
  serializeSessionBackup,
  type EiSyncBackupPayload,
} from '@/lib/sessionBackup';
import { computeSessionStats } from '@/lib/sessionStats';
import {
  DEFAULT_STUDIO_THEME,
  STUDIO_ACCENT_OPTIONS,
  type StudioThemePrefs,
} from '@/lib/studioTheme';
import type { BehaviorSignal, VibePreset } from '@/types/queue';
import type { Track } from '@/types/track';

interface SessionInsightsPanelProps {
  history: Track[];
  journalTimestampsMs?: number[];
  currentTrack: Track | null;
  behaviorSignals: BehaviorSignal[];
  playlists: Record<string, Track[]>;
  presets: VibePreset[];
  blockedArtists: string[];
  themePrefs?: StudioThemePrefs;
  onThemePrefsChange?: (next: StudioThemePrefs) => void;
  onRestoreBackup: (payload: EiSyncBackupPayload) => void;
}

export function SessionInsightsPanel({
  history,
  journalTimestampsMs = [],
  currentTrack,
  behaviorSignals,
  playlists,
  presets,
  blockedArtists,
  themePrefs = DEFAULT_STUDIO_THEME,
  onThemePrefsChange,
  onRestoreBackup,
}: SessionInsightsPanelProps) {
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stats = useMemo(
    () => computeSessionStats(history, currentTrack, behaviorSignals, journalTimestampsMs),
    [behaviorSignals, currentTrack, history, journalTimestampsMs],
  );

  const handleExport = () => {
    const json = serializeSessionBackup({ playlists, presets, blockedArtists });
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `eisync-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Exported session backup JSON.');
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    try {
      const text = await file.text();
      const parsed = parseSessionBackup(text);
      if (!parsed) {
        setStatusMessage('Invalid backup file format.');
        return;
      }
      onRestoreBackup(parsed);
      setStatusMessage(
        `Restored ${Object.keys(parsed.playlists).length} playlists and ${parsed.presets.length} presets.`,
      );
    } catch {
      setStatusMessage('Could not read backup file.');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between border-b border-border pb-2.5 font-mono text-[11px] text-muted">
        <span className="inline-flex items-center gap-1.5 uppercase">
          <BarChart3 className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
          Session Taste Insights
        </span>
        <span className="text-cyan">{stats.tracksPlayed} played</span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-[2px] border border-border/90 bg-control/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <span className="font-mono text-[10px] tracking-wider text-muted uppercase">
            Avg Energy
          </span>
          <p className="mt-1 font-mono text-base font-semibold text-accent tabular-nums">
            {stats.avgEnergy !== null ? `${Math.round(stats.avgEnergy * 100)}%` : '--'}
          </p>
        </div>
        <div className="rounded-[2px] border border-border/90 bg-control/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <span className="font-mono text-[10px] tracking-wider text-muted uppercase">
            Avg Tempo
          </span>
          <p className="mt-1 font-mono text-base font-semibold text-cyan tabular-nums">
            {stats.avgBpm !== null ? `${stats.avgBpm} BPM` : '--'}
          </p>
        </div>
        <div className="rounded-[2px] border border-border/90 bg-control/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <span className="font-mono text-[10px] tracking-wider text-muted uppercase">
            Liked Signals
          </span>
          <p className="mt-1 font-mono text-base font-semibold text-text tabular-nums">
            {stats.likesCount}
          </p>
        </div>
        <div className="rounded-[2px] border border-border/90 bg-control/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <span className="font-mono text-[10px] tracking-wider text-muted uppercase">
            Early Skips
          </span>
          <p className="mt-1 font-mono text-base font-semibold text-text tabular-nums">
            {stats.skipsCount}
          </p>
        </div>
        <div className="rounded-[2px] border border-border/90 bg-control/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <span className="font-mono text-[10px] tracking-wider text-muted uppercase">
            Listening Time
          </span>
          <p className="mt-1 font-mono text-base font-semibold text-cyan tabular-nums">
            {stats.totalListeningMinutes} min
          </p>
        </div>
        <div className="rounded-[2px] border border-border/90 bg-control/85 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]">
          <span className="font-mono text-[10px] tracking-wider text-muted uppercase">
            Day Streak
          </span>
          <p className="mt-1 font-mono text-base font-semibold text-accent tabular-nums">
            {stats.dayStreak}d
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[11px] text-muted uppercase">Top Moods</span>
        {stats.topMoods.length === 0 ? (
          <p className="text-xs text-muted">Play a few tracks to build your live mood profile.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {stats.topMoods.map((item) => (
              <span
                key={item.label}
                className="rounded-[2px] border border-cyan/40 bg-cyan/10 px-2 py-1 font-mono text-[11px] text-cyan"
              >
                {item.label} · {item.count}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[11px] text-muted uppercase">Top Artists</span>
        {stats.topArtists.length === 0 ? (
          <p className="text-xs text-muted">No artist history logged yet this session.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-border border border-border bg-control/50">
            {stats.topArtists.map((item) => (
              <li
                key={item.label}
                className="flex items-center justify-between px-2.5 py-1.5 text-xs"
              >
                <span className="truncate text-text">{item.label}</span>
                <span className="font-mono text-[11px] text-muted tabular-nums">
                  {item.count}x
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {onThemePrefsChange ? (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <span className="font-mono text-[11px] text-muted uppercase">Studio Appearance</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {STUDIO_ACCENT_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={themePrefs.accent === option.id}
                onClick={() => onThemePrefsChange({ ...themePrefs, accent: option.id })}
                className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2 font-mono text-[10px] transition-colors ${
                  themePrefs.accent === option.id
                    ? 'border-cyan bg-cyan/15 text-text font-semibold'
                    : 'border-border bg-control text-muted hover:text-text'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: option.swatch }}
                />
                {option.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {(['comfortable', 'compact'] as const).map((density) => (
              <button
                key={density}
                type="button"
                aria-pressed={themePrefs.density === density}
                onClick={() => onThemePrefsChange({ ...themePrefs, density })}
                className={`min-h-8 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[10px] uppercase transition-colors ${
                  themePrefs.density === density
                    ? 'border-accent bg-accent/15 text-accent font-semibold'
                    : 'border-border bg-control text-muted hover:text-text'
                }`}
              >
                {density}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-2 border-t border-border pt-3">
        <span className="font-mono text-[11px] text-muted uppercase">Session Backup &amp; Restore</span>
        <p className="text-xs text-muted">
          Export or restore your named playlists, custom presets, and blocked artists as JSON.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3 font-mono text-[11px] text-text transition-colors hover:border-cyan hover:text-cyan"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3 font-mono text-[11px] text-text transition-colors hover:border-accent hover:text-accent"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Restore JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(event) => void handleImportFile(event)}
            className="sr-only"
            aria-label="Import EiSync backup JSON"
          />
        </div>
        {statusMessage ? (
          <p className="font-mono text-[11px] text-cyan">{statusMessage}</p>
        ) : null}
      </div>
    </div>
  );
}
