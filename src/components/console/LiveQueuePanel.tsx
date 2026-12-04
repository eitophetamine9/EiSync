'use client';

import { ArrowDown, ArrowUp, ListMusic, Play, RotateCw } from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import type { QueuedTrack } from '@/types/queue';

interface LiveQueuePanelProps {
  queue: QueuedTrack[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onPlayQueueIndex: (index: number) => void;
  onMoveItem: (fromIndex: number, toIndex: number) => void;
  onRerollQueue: () => void;
}

export function LiveQueuePanel({
  queue,
  selectedIndex,
  onSelectIndex,
  onPlayQueueIndex,
  onMoveItem,
  onRerollQueue,
}: LiveQueuePanelProps) {
  return (
    <section
      aria-label="Live Explainable Queue"
      className="flex flex-col gap-4 rounded-lg border border-border bg-deck p-4"
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <ListMusic className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-tight text-text">
            Explainable Queue
          </h2>
        </div>

        <button
          type="button"
          onClick={onRerollQueue}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded border border-border bg-control px-3 py-1.5 text-xs font-medium text-text transition-colors hover:border-accent"
        >
          <RotateCw className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Re-roll
          <kbd className="ml-0.5 hidden rounded bg-deck px-1 font-mono text-[10px] text-muted sm:inline">
            R
          </kbd>
        </button>
      </div>

      {queue.length === 0 ? (
        <div className="rounded border border-dashed border-border p-6 text-center text-xs text-muted">
          No upcoming tracks match the current pool. Add tracks or widen your BPM/mood filters.
        </div>
      ) : (
        <ol className="console-scroll flex flex-col gap-2 lg:max-h-[34rem] lg:overflow-y-auto lg:pr-1">
          {queue.map((item, index) => {
            const selected = index === selectedIndex;
            const energyPercent = Math.round((item.track.energy ?? item.targetEnergyAtSlot) * 100);

            return (
              <li
                key={item.track.id}
                onClick={() => onSelectIndex(index)}
                className={`flex cursor-pointer flex-col gap-2 rounded border p-2.5 transition-colors ${
                  selected
                    ? 'border-accent bg-control'
                    : 'border-border bg-control/60 hover:border-muted/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] tabular-nums text-muted">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <SourceBadge source={item.track.source} compact />
                      <span className="truncate text-sm font-medium text-text">
                        {item.track.title}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate pl-6 text-xs text-muted">
                      {item.track.artist}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move ${item.track.title} up`}
                      disabled={index === 0}
                      onClick={(event) => {
                        event.stopPropagation();
                        onMoveItem(index, index - 1);
                      }}
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-border bg-deck text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${item.track.title} down`}
                      disabled={index === queue.length - 1}
                      onClick={(event) => {
                        event.stopPropagation();
                        onMoveItem(index, index + 1);
                      }}
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-border bg-deck text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Play ${item.track.title} now`}
                      onClick={(event) => {
                        event.stopPropagation();
                        onPlayQueueIndex(index);
                      }}
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-border bg-deck text-accent hover:border-accent"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pl-6">
                  <span className="text-[11px] text-accent">{item.matchSummary}</span>

                  <div className="flex items-center gap-2">
                    <div
                      aria-label={`Track energy ${energyPercent}%`}
                      className="h-1.5 w-16 overflow-hidden rounded-full bg-deck"
                    >
                      <div
                        className="h-full bg-cue transition-all"
                        style={{ width: `${energyPercent}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-muted">
                      {Math.round(item.score * 100)}%
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
