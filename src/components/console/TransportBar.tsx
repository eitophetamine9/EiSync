'use client';

import type { RefObject } from 'react';
import { Pause, Play, SkipBack, SkipForward, Volume2 } from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import type { UnifiedPlayerState } from '@/types/player';

interface TransportBarProps {
  state: UnifiedPlayerState;
  youtubeContainerRef: RefObject<HTMLDivElement | null>;
  highlighted?: boolean;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (positionMs: number) => void;
  onVolumeChange: (volume: number) => void;
}

function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function TransportBar({
  state,
  youtubeContainerRef,
  highlighted = false,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
}: TransportBarProps) {
  const { currentTrack, isPlaying, progressMs, durationMs, volume, activeSource, errorMessage } =
    state;
  const maxDuration = Math.max(durationMs, currentTrack?.durationMs ?? 0, 1);

  return (
    <footer
      data-tour="transport-deck"
      aria-label="Unified Playback Transport"
      className={`sticky bottom-0 z-30 border-t bg-deck/95 pb-[env(safe-area-inset-bottom)] backdrop-blur transition-colors ${
        highlighted ? 'border-accent' : 'border-border'
      }`}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2 px-4 py-3 sm:px-6">
        {errorMessage ? (
          <div
            role="status"
            className="rounded-[2px] border border-cue/50 bg-control px-2.5 py-1 text-xs text-cue"
          >
            {errorMessage}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div
              className={`relative h-12 w-20 shrink-0 overflow-hidden rounded-[2px] border bg-canvas ${
                activeSource === 'youtube' ? 'border-accent' : 'border-border'
              }`}
            >
              <div ref={youtubeContainerRef} className="h-full w-full" />
              {activeSource !== 'youtube' ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-control font-mono text-[10px] text-muted">
                  {activeSource === 'spotify' ? 'AUDIO' : 'IDLE'}
                </div>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              {currentTrack ? (
                <>
                  <div className="flex items-center gap-2">
                    <SourceBadge source={currentTrack.source} compact />
                    <span className="truncate text-sm font-medium text-text">
                      {currentTrack.title}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted">{currentTrack.artist}</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-text">Deck Idle</p>
                  <p className="text-xs text-muted">
                    Select a track or press Space to start the queue
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous track"
              onClick={onPrevious}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-text transition-colors hover:border-muted"
            >
              <SkipBack className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
              onClick={onTogglePlayPause}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] bg-accent text-on-accent transition-opacity hover:opacity-90"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-label="Next track"
              onClick={onNext}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-text transition-colors hover:border-muted"
            >
              <SkipForward className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <Volume2 className="h-4 w-4 text-muted" aria-hidden="true" />
            <label htmlFor="transport-volume" className="sr-only">
              Master volume
            </label>
            <input
              id="transport-volume"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(event) => onVolumeChange(Number(event.target.value))}
              className="h-1.5 w-24 cursor-pointer appearance-none rounded-[2px] bg-control accent-accent"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="w-10 text-right font-mono text-[11px] tabular-nums text-muted">
            {formatTime(progressMs)}
          </span>
          <label htmlFor="transport-scrubber" className="sr-only">
            Playback position
          </label>
          <input
            id="transport-scrubber"
            type="range"
            min={0}
            max={maxDuration}
            step={500}
            value={Math.min(progressMs, maxDuration)}
            onChange={(event) => onSeek(Number(event.target.value))}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-[2px] bg-control accent-accent"
          />
          <span className="w-10 font-mono text-[11px] tabular-nums text-muted">
            {formatTime(durationMs || (currentTrack?.durationMs ?? 0))}
          </span>
        </div>
      </div>
    </footer>
  );
}
