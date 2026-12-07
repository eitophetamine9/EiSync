'use client';

import { useMemo, useState } from 'react';
import { STARTER_TRACK_POOL, STARTER_VIBE_PRESETS } from '@/lib/demoCatalog';
import { buildDynamicQueue } from '@/lib/queueEngine';

export function LandingQueuePreview() {
  const [presetIndex, setPresetIndex] = useState(0);
  const activePreset = STARTER_VIBE_PRESETS[presetIndex] ?? STARTER_VIBE_PRESETS[0]!;

  const previewQueue = useMemo(() => {
    return buildDynamicQueue({
      candidates: STARTER_TRACK_POOL,
      config: {
        moodFilters: activePreset.moodFilters,
        targetEnergy: activePreset.targetEnergy,
        energyTolerance: activePreset.energyTolerance,
        bpmRange: { min: activePreset.bpmMin, max: activePreset.bpmMax },
        arcMode: activePreset.arcMode,
        cooldownTracks: activePreset.cooldownTracks,
        maxQueueLength: 4,
      },
    });
  }, [activePreset]);

  return (
    <div className="w-full min-w-0 overflow-hidden rounded-[2px] border border-border bg-deck">
      <div className="flex flex-col gap-2.5 border-b border-border px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2 w-2 shrink-0 rounded-[1px] bg-cyan" aria-hidden="true" />
          <span className="truncate font-mono text-[11px] font-medium tracking-wider text-text uppercase">
            Live Queue Simulation
          </span>
        </div>

        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="Preview vibe presets"
        >
          {STARTER_VIBE_PRESETS.map((preset, index) => {
            const active = index === presetIndex;
            return (
              <button
                key={preset.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPresetIndex(index)}
                className={`min-h-9 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[10px] uppercase transition-colors ${
                  active
                    ? 'border-accent bg-accent text-on-accent font-semibold'
                    : 'border-border bg-control text-muted hover:text-text'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-b border-border bg-control/60 px-3.5 py-2 font-mono text-[10px] text-muted sm:px-4 sm:text-[11px]">
        <span className="truncate">
          Arc <strong className="text-cyan capitalize">{activePreset.arcMode.replace('_', ' ')}</strong>
        </span>
        <span className="text-center tabular-nums">
          Energy <strong className="text-text">{activePreset.targetEnergy.toFixed(2)}</strong>
        </span>
        <span className="text-right tabular-nums">
          <strong className="text-accent">{activePreset.bpmMin}–{activePreset.bpmMax}</strong> BPM
        </span>
      </div>

      <ol className="divide-y divide-border">
        {previewQueue.map((item, idx) => (
          <li
            key={item.track.id}
            className={`flex items-center justify-between gap-2.5 px-3.5 py-3 transition-colors sm:gap-3 sm:px-4 ${
              idx === 0 ? 'bg-control/70' : 'hover:bg-control/40'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] tabular-nums text-muted">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-[1px] ${
                    item.track.source === 'spotify' ? 'bg-spotify' : 'bg-youtube'
                  }`}
                />
                <span className="truncate text-sm font-medium text-text">
                  {item.track.title}
                </span>
              </div>
              <p className="mt-0.5 truncate pl-6 text-xs text-muted">
                {item.track.artist} · {item.matchSummary}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] tabular-nums">
              <span className="hidden text-muted sm:inline">
                {item.track.bpm ? `${Math.round(item.track.bpm)} BPM` : '--'}
              </span>
              <span className="rounded-[2px] border border-border bg-control px-1.5 py-0.5 text-accent">
                {Math.round(item.score * 100)}%
              </span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
