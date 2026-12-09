'use client';

import { useState } from 'react';
import { Moon, X } from 'lucide-react';
import { formatSleepCountdown } from '@/lib/player/useSleepTimer';
import type { SleepTimerState } from '@/types/player';

interface SleepTimerPopoverProps {
  sleepState: SleepTimerState;
  onStartMinutes: (minutes: number) => void;
  onSetEndOfTrack: () => void;
  onCancel: () => void;
}

const PRESET_MINUTES = [15, 30, 45, 60] as const;

export function SleepTimerPopover({
  sleepState,
  onStartMinutes,
  onSetEndOfTrack,
  onCancel,
}: SleepTimerPopoverProps) {
  const [open, setOpen] = useState(false);
  const active = sleepState.mode !== 'off';

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Sleep Timer"
        aria-expanded={open}
        title="Sleep Timer"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-[6px] border bg-control/90 px-3 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
          active
            ? 'border-cyan text-cyan'
            : 'border-border/80 text-muted hover:border-cyan hover:text-text'
        }`}
      >
        <Moon className="h-4 w-4" aria-hidden="true" />
        {sleepState.mode === 'countdown' ? (
          <span className="tabular-nums">{formatSleepCountdown(sleepState.remainingSeconds)}</span>
        ) : sleepState.mode === 'end_of_track' ? (
          <span>EOT</span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Sleep Timer options"
          className="absolute bottom-13 right-0 z-40 w-56 rounded-[4px] border border-border bg-deck p-3 shadow-[0_18px_40px_rgba(0,0,0,0.75)]"
        >
          <div className="mb-2 flex items-center justify-between border-b border-border pb-2">
            <span className="font-mono text-[11px] font-semibold text-text uppercase">
              Sleep Timer
            </span>
            <button
              type="button"
              aria-label="Close sleep timer menu"
              onClick={() => setOpen(false)}
              className="cursor-pointer text-muted hover:text-text"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {PRESET_MINUTES.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  onStartMinutes(mins);
                  setOpen(false);
                }}
                className="min-h-9 cursor-pointer rounded-[2px] border border-border bg-control font-mono text-xs text-text transition-colors hover:border-cyan hover:text-cyan"
              >
                {mins} min
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onSetEndOfTrack();
              setOpen(false);
            }}
            className="mt-1.5 min-h-9 w-full cursor-pointer rounded-[2px] border border-border bg-control px-2.5 text-left font-mono text-xs text-text transition-colors hover:border-accent hover:text-accent"
          >
            End of current track
          </button>

          {active ? (
            <button
              type="button"
              onClick={() => {
                onCancel();
                setOpen(false);
              }}
              className="mt-1.5 min-h-8 w-full cursor-pointer rounded-[2px] border border-danger/50 bg-danger/10 font-mono text-[11px] text-danger transition-colors hover:bg-danger/20"
            >
              Cancel Timer
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
