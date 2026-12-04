'use client';

import { ArrowLeft, ArrowRight, X } from 'lucide-react';

export interface TourStep {
  id: 'ai-command' | 'track-crate' | 'explainable-queue' | 'transport-deck';
  title: string;
  description: string;
}

export const DECK_TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'ai-command',
    title: '01 / AI Command Bar',
    description:
      'Describe what you are doing in plain language. EiSync maps your prompt to moods, BPM bounds, and an energy arc automatically.',
  },
  {
    id: 'track-crate',
    title: '02 / Track Crate & Importer',
    description:
      'Paste any YouTube or public Spotify playlist URL, or search live. Newly imported tracks are auto-profiled for mood, energy, and BPM.',
  },
  {
    id: 'explainable-queue',
    title: '03 / Explainable Queue',
    description:
      'See why every upcoming track fits the curve. Skipping under 20 seconds adapts the queue away from that artist and energy bracket.',
  },
  {
    id: 'transport-deck',
    title: '04 / Unified Transport Deck',
    description:
      'Control YouTube and optional Spotify playback from one bar. Use Space (play/pause), N (next), J/K (reorder), and R (re-roll).',
  },
] as const;

interface SpotlightTourProps {
  open: boolean;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onClose: () => void;
}

export function SpotlightTour({
  open,
  stepIndex,
  onStepChange,
  onClose,
}: SpotlightTourProps) {
  if (!open) {
    return null;
  }

  const current = DECK_TOUR_STEPS[stepIndex] ?? DECK_TOUR_STEPS[0]!;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === DECK_TOUR_STEPS.length - 1;

  return (
    <aside
      aria-label="Studio Walkthrough"
      className="flex w-full min-w-0 flex-wrap items-center justify-between gap-3 rounded-[2px] border border-accent bg-deck px-3.5 py-2.5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] font-semibold text-accent uppercase">
            {current.title}
          </span>
          <span className="font-mono text-[10px] text-muted">
            ({stepIndex + 1}/{DECK_TOUR_STEPS.length})
          </span>
        </div>
        <p className="mt-0.5 text-xs text-text">{current.description}</p>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          disabled={isFirst}
          onClick={() => onStepChange(Math.max(0, stepIndex - 1))}
          aria-label="Previous walkthrough step"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-text disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 cursor-pointer rounded-[2px] bg-accent px-3 text-xs font-semibold text-on-accent uppercase"
          >
            Done
          </button>
        ) : (
          <button
            type="button"
            onClick={() =>
              onStepChange(Math.min(DECK_TOUR_STEPS.length - 1, stepIndex + 1))
            }
            className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-[2px] bg-accent px-3 text-xs font-semibold text-on-accent uppercase"
          >
            Next
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss walkthrough"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-muted hover:text-text"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
