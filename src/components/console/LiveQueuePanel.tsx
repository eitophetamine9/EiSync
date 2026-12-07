'use client';

import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  History,
  ListMusic,
  Play,
  RotateCw,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import type { BehaviorSignalKind, QueuedTrack } from '@/types/queue';
import type { Track } from '@/types/track';

interface LiveQueuePanelProps {
  queue: QueuedTrack[];
  history?: Track[];
  selectedIndex: number;
  highlighted?: boolean;
  likedTrackIds?: ReadonlySet<string>;
  dislikedTrackIds?: ReadonlySet<string>;
  onSelectIndex: (index: number) => void;
  onPlayQueueIndex: (index: number) => void;
  onMoveItem: (fromIndex: number, toIndex: number) => void;
  onRerollQueue: () => void;
  onSignalTrack?: (track: Track, kind: BehaviorSignalKind) => void;
  onReplayHistory?: (track: Track) => void;
}

export function LiveQueuePanel({
  queue,
  history = [],
  selectedIndex,
  highlighted = false,
  likedTrackIds,
  dislikedTrackIds,
  onSelectIndex,
  onPlayQueueIndex,
  onMoveItem,
  onRerollQueue,
  onSignalTrack,
  onReplayHistory,
}: LiveQueuePanelProps) {
  const [viewMode, setViewMode] = useState<'queue' | 'history'>('queue');
  return (
    <section
      data-tour="explainable-queue"
      aria-label="Up Next Queue"
      className={`flex w-full min-w-0 flex-col gap-4 rounded-[2px] border bg-deck/90 p-3.5 backdrop-blur-md sm:p-4 transition-colors ${
        highlighted ? 'border-accent' : 'border-border'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('queue')}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 font-mono text-xs uppercase transition-colors ${
              viewMode === 'queue'
                ? 'border-cyan bg-cyan/15 text-text'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            <ListMusic className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
            Up Next ({queue.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('history')}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 font-mono text-xs uppercase transition-colors ${
              viewMode === 'history'
                ? 'border-accent bg-accent/15 text-text'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            <History className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            History ({history.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onRerollQueue}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3 py-1.5 text-xs font-medium text-text transition-colors hover:border-accent"
        >
          <RotateCw className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Re-roll
          <kbd className="ml-0.5 hidden rounded-[2px] bg-deck px-1 font-mono text-[10px] text-muted sm:inline">
            R
          </kbd>
        </button>
      </div>

      {viewMode === 'history' ? (
        history.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-border p-8 text-center text-xs text-muted">
            Played and skipped tracks from this session appear here for one-click replay.
          </div>
        ) : (
          <ol
            data-lenis-prevent
            className="console-scroll flex flex-col divide-y divide-border border border-border bg-control/50 lg:max-h-[42rem] lg:overflow-y-auto"
          >
            {[...history].reverse().map((track, idx) => (
              <li
                key={`${track.id}-${idx}`}
                className="flex items-center justify-between gap-3 p-3 transition-colors hover:bg-deck/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <SourceBadge source={track.source} compact />
                    <span className="truncate text-sm font-medium text-text">{track.title}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted">{track.artist}</p>
                </div>
                {onReplayHistory ? (
                  <button
                    type="button"
                    aria-label={`Replay ${track.title}`}
                    onClick={() => onReplayHistory(track)}
                    className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-accent hover:border-accent"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </li>
            ))}
          </ol>
        )
      ) : queue.length === 0 ? (
        <div className="rounded-[2px] border border-dashed border-border p-8 text-center text-xs text-muted">
          No upcoming tracks match the current pool. Import a playlist or adjust Tuning.
        </div>
      ) : (
        <ol
          data-lenis-prevent
          className="console-scroll flex flex-col divide-y divide-border border border-border bg-control/50 lg:max-h-[42rem] lg:overflow-y-auto"
        >
          {queue.map((item, index) => {
            const selected = index === selectedIndex;
            const energyPercent = Math.round((item.track.energy ?? item.targetEnergyAtSlot) * 100);

            return (
              <li
                key={item.track.id}
                onClick={() => onSelectIndex(index)}
                className={`flex cursor-pointer flex-col gap-2 p-3 transition-colors ${
                  selected
                    ? 'bg-deck ring-1 ring-inset ring-accent'
                    : 'hover:bg-deck/60'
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
                    {onSignalTrack ? (
                      <>
                        <button
                          type="button"
                          aria-label={`Like ${item.track.title}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            onSignalTrack(item.track, 'liked');
                          }}
                          className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck transition-colors ${
                            likedTrackIds?.has(item.track.id)
                              ? 'border-cyan text-cyan'
                              : 'text-muted hover:text-text'
                          }`}
                        >
                          <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Dislike ${item.track.title}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            onSignalTrack(item.track, 'disliked');
                          }}
                          className={`inline-flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck transition-colors ${
                            dislikedTrackIds?.has(item.track.id)
                              ? 'border-accent text-accent'
                              : 'text-muted hover:text-text'
                          }`}
                        >
                          <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      aria-label={`Move ${item.track.title} up`}
                      disabled={index === 0}
                      onClick={(event) => {
                        event.stopPropagation();
                        onMoveItem(index, index - 1);
                      }}
                      className="inline-flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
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
                      className="inline-flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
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
                      className="inline-flex h-8 w-8 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-accent hover:border-accent"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pl-6">
                  <span className="text-[11px] text-cyan">{item.matchSummary}</span>

                  <div className="flex items-center gap-2">
                    <div
                      aria-label={`Track energy ${energyPercent}%`}
                      className="h-1.5 w-16 overflow-hidden rounded-[2px] bg-deck"
                    >
                      <div
                        className="h-full bg-cyan transition-all"
                        style={{ width: `${energyPercent}%` }}
                      />
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-accent">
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
