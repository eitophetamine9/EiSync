'use client';

import { useState } from 'react';
import { Gauge, Repeat, SlidersHorizontal, X } from 'lucide-react';
import { CROSSFADE_PROFILES, inferCrossfadeProfile } from '@/lib/player/playbackErrors';
import type { AbLoopState, CrossfadeProfile, PlaybackRate } from '@/types/player';

interface PlaybackOptionsPopoverProps {
  playbackRate: PlaybackRate;
  abLoop: AbLoopState;
  progressMs: number;
  crossfadeSeconds?: number;
  onRateChange: (rate: PlaybackRate) => void;
  onCrossfadeProfileChange?: (profile: CrossfadeProfile) => void;
  onSetLoopStart: (ms: number) => void;
  onSetLoopEnd: (ms: number) => void;
  onClearLoop: () => void;
}

const RATES: readonly PlaybackRate[] = [0.75, 0.85, 1, 1.15, 1.25, 1.5];

function fmt(ms: number | null): string {
  if (ms === null) {
    return '--:--';
  }
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function PlaybackOptionsPopover({
  playbackRate,
  abLoop,
  progressMs,
  crossfadeSeconds = 0,
  onRateChange,
  onCrossfadeProfileChange,
  onSetLoopStart,
  onSetLoopEnd,
  onClearLoop,
}: PlaybackOptionsPopoverProps) {
  const [open, setOpen] = useState(false);
  const loopActive = abLoop.startMs !== null && abLoop.endMs !== null;
  const activeProfile = inferCrossfadeProfile(crossfadeSeconds);
  const active = playbackRate !== 1 || abLoop.startMs !== null || activeProfile !== 'off';

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Playback speed and A-B loop options"
        title="Speed & A-B Loop"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex h-11 cursor-pointer items-center gap-1 rounded-[6px] border bg-control/90 px-3 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
          active
            ? 'border-cyan text-cyan'
            : 'border-border/80 text-muted hover:border-cyan hover:text-text'
        }`}
      >
        <Gauge className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{playbackRate === 1 ? (loopActive ? 'A-B' : '1x') : `${playbackRate}x`}</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Speed and A-B Loop Controls"
          className="absolute right-0 bottom-13 z-40 w-60 rounded-[2px] border border-border bg-deck p-3 shadow-[0_16px_40px_rgba(0,0,0,0.75)]"
        >
          <div className="mb-2 flex items-center justify-between border-b border-border pb-1.5">
            <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan uppercase">
              Speed &amp; A-B Loop
            </span>
            <button
              type="button"
              aria-label="Close playback options"
              onClick={() => setOpen(false)}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] text-muted hover:text-text"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-mono text-[10px] text-muted uppercase">Playback Speed</span>
            <div className="grid grid-cols-3 gap-1">
              {RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onRateChange(rate)}
                  className={`min-h-8 cursor-pointer rounded-[2px] border font-mono text-[11px] transition-colors ${
                    playbackRate === rate
                      ? 'border-accent bg-accent/15 text-accent font-semibold'
                      : 'border-border bg-control text-text hover:border-cyan'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            {onCrossfadeProfileChange ? (
              <div className="mt-1 border-t border-border pt-2">
                <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-muted uppercase">
                  <span className="inline-flex items-center gap-1">
                    <SlidersHorizontal className="h-3 w-3 text-accent" aria-hidden="true" />
                    Crossfade Curve
                  </span>
                  <span className="text-accent">{activeProfile}</span>
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {CROSSFADE_PROFILES.map((profile) => (
                    <button
                      key={profile.id}
                      type="button"
                      title={profile.description}
                      onClick={() => onCrossfadeProfileChange(profile.id)}
                      className={`min-h-8 cursor-pointer rounded-[2px] border px-1.5 font-mono text-[10px] transition-colors ${
                        activeProfile === profile.id
                          ? 'border-cyan bg-cyan/15 font-semibold text-cyan'
                          : 'border-border bg-control text-text hover:border-cyan'
                      }`}
                    >
                      {profile.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-1 border-t border-border pt-2">
              <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-muted uppercase">
                <span className="inline-flex items-center gap-1">
                  <Repeat className="h-3 w-3 text-cyan" aria-hidden="true" />
                  A-B Section Loop
                </span>
                <span className="text-cyan">
                  {fmt(abLoop.startMs)} → {fmt(abLoop.endMs)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => onSetLoopStart(progressMs)}
                  className="min-h-8 cursor-pointer rounded-[2px] border border-border bg-control font-mono text-[11px] text-text transition-colors hover:border-cyan"
                >
                  Set A
                </button>
                <button
                  type="button"
                  disabled={abLoop.startMs === null}
                  onClick={() => onSetLoopEnd(progressMs)}
                  className="min-h-8 cursor-pointer rounded-[2px] border border-border bg-control font-mono text-[11px] text-text transition-colors hover:border-accent disabled:opacity-40"
                >
                  Set B
                </button>
                <button
                  type="button"
                  disabled={abLoop.startMs === null && abLoop.endMs === null}
                  onClick={onClearLoop}
                  className="min-h-8 cursor-pointer rounded-[2px] border border-border bg-control font-mono text-[11px] text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
