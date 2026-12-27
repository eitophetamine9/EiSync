'use client';

import { useState, type RefObject } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Disc3,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Volume2,
} from 'lucide-react';
import Image from 'next/image';
import { PlaybackDiagnosticsPopover } from '@/components/console/PlaybackDiagnosticsPopover';
import { PlaybackOptionsPopover } from '@/components/console/PlaybackOptionsPopover';
import { SleepTimerPopover } from '@/components/console/SleepTimerPopover';
import { EqualizerBars } from '@/components/ui/EqualizerBars';
import { SourceBadge } from '@/components/ui/SourceBadge';
import type {
  CrossfadeProfile,
  PlaybackDiagnosticsSnapshot,
  PlaybackRate,
  SleepTimerState,
  UnifiedPlayerState,
} from '@/types/player';
import type { TrackCuePoint } from '@/types/track';

interface TransportBarProps {
  state: UnifiedPlayerState;
  youtubeContainerRef: RefObject<HTMLDivElement | null>;
  highlighted?: boolean;
  isCurrentSaved?: boolean;
  sleepState?: SleepTimerState;
  cuePoints?: TrackCuePoint[];
  diagnostics?: PlaybackDiagnosticsSnapshot;
  isOffline?: boolean;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (positionMs: number) => void;
  onVolumeChange: (volume: number) => void;
  onUnmuteAndResume: () => void;
  onSkipToNextYouTube: () => void;
  onToggleSaveCurrent?: () => void;
  onStartSleepMinutes?: (minutes: number) => void;
  onSetSleepEndOfTrack?: () => void;
  onCancelSleepTimer?: () => void;
  onCycleRepeatMode?: () => void;
  onPlaybackRateChange?: (rate: PlaybackRate) => void;
  onCrossfadeProfileChange?: (profile: CrossfadeProfile) => void;
  onSetLoopStart?: (ms: number) => void;
  onSetLoopEnd?: (ms: number) => void;
  onClearLoop?: () => void;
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
  isCurrentSaved = false,
  sleepState,
  cuePoints = [],
  diagnostics,
  isOffline = false,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onSeek,
  onVolumeChange,
  onUnmuteAndResume,
  onSkipToNextYouTube,
  onToggleSaveCurrent,
  onStartSleepMinutes,
  onSetSleepEndOfTrack,
  onCancelSleepTimer,
  onCycleRepeatMode,
  onPlaybackRateChange,
  onCrossfadeProfileChange,
  onSetLoopStart,
  onSetLoopEnd,
  onClearLoop,
}: TransportBarProps) {
  const {
    currentTrack,
    isPlaying,
    isAudioMuted,
    progressMs,
    durationMs,
    volume,
    activeSource,
    providerStatus,
    errorMessage,
  } = state;
  const maxDuration = Math.max(durationMs, currentTrack?.durationMs ?? 0, 1);
  const [scrubbingMs, setScrubbingMs] = useState<number | null>(null);
  const displayedProgressMs = scrubbingMs ?? Math.min(progressMs, maxDuration);
  const showSpotifyFallbackAction =
    Boolean(errorMessage) &&
    currentTrack?.source === 'spotify' &&
    providerStatus.spotify !== 'ready';

  return (
    <footer
      data-tour="transport-deck"
      aria-label="Unified Playback Transport"
      className={`border-t bg-deck/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl transition-colors ${
        highlighted ? 'border-accent' : 'border-border/90'
      }`}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-2.5 px-3 py-3 sm:gap-3 sm:px-6 sm:py-4">
        {isAudioMuted ? (
          <button
            type="button"
            onClick={onUnmuteAndResume}
            className="w-full cursor-pointer rounded-[6px] border border-accent bg-accent/15 px-3 py-1.5 text-left font-mono text-xs text-accent transition-colors hover:bg-accent/25"
          >
            Click to unmute / resume audio
          </button>
        ) : null}

        {errorMessage ? (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-accent/50 bg-control px-3 py-1.5 text-xs text-accent"
          >
            <span>{errorMessage}</span>
            {showSpotifyFallbackAction ? (
              <button
                type="button"
                onClick={onSkipToNextYouTube}
                className="cursor-pointer rounded-[4px] border border-border bg-deck px-2.5 py-1 font-mono text-[11px] text-text transition-colors hover:border-accent"
              >
                Skip to YouTube track
              </button>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            <div
              className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-[6px] border bg-canvas shadow-[0_6px_20px_rgba(0,0,0,0.45)] sm:h-16 sm:w-16 ${
                activeSource === 'youtube' ? 'border-accent/80' : 'border-border'
              }`}
            >
              <div ref={youtubeContainerRef} className="h-full w-full" />
              {currentTrack?.artworkUrl ? (
                <Image
                  src={currentTrack.artworkUrl}
                  alt={`${currentTrack.title} cover`}
                  width={64}
                  height={64}
                  unoptimized
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                />
              ) : activeSource !== 'youtube' ? (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-control font-mono text-[10px] text-muted">
                  <Disc3 className="h-6 w-6 text-cyan" aria-hidden="true" />
                </div>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              {currentTrack ? (
                <>
                  <div className="flex items-center gap-2">
                    <EqualizerBars active={isPlaying} />
                    <SourceBadge source={currentTrack.source} compact />
                    <span className="truncate text-sm font-semibold text-text sm:text-base">
                      {currentTrack.title}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-muted sm:text-sm">
                    {currentTrack.artist}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm font-semibold text-text sm:text-base">Ready to Play</p>
                  <p className="mt-0.5 text-xs text-muted sm:text-sm">
                    Type a mood above, pick a preset, or press Space to start
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Previous track"
              onClick={onPrevious}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border border-border/80 bg-control/90 text-text transition-colors hover:border-cyan/70 hover:text-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
            >
              <SkipBack className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label={isPlaying ? 'Pause playback' : 'Start playback'}
              onClick={onTogglePlayPause}
              className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-accent text-on-accent shadow-[0_0_26px_rgba(255,107,26,0.42)] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-deck sm:h-13 sm:w-13"
            >
              {isPlaying ? (
                <Pause className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
              ) : (
                <Play className="h-5 w-5 translate-x-0.5 sm:h-6 sm:w-6" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-label="Next track"
              onClick={onNext}
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border border-border/80 bg-control/90 text-text transition-colors hover:border-cyan/70 hover:text-cyan focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
            >
              <SkipForward className="h-4.5 w-4.5" aria-hidden="true" />
            </button>

            {currentTrack && onToggleSaveCurrent ? (
              <button
                type="button"
                aria-label={isCurrentSaved ? 'Remove from Playlist (P)' : 'Keep in Playlist (P)'}
                title={isCurrentSaved ? 'Remove from Playlist (P)' : 'Keep in Playlist (P)'}
                onClick={onToggleSaveCurrent}
                className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border bg-control/90 transition-colors ${
                  isCurrentSaved
                    ? 'border-cyan text-cyan'
                    : 'border-border/80 text-muted hover:border-cyan hover:text-text'
                }`}
              >
                {isCurrentSaved ? (
                  <BookmarkCheck className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>
            ) : null}
            {onCycleRepeatMode ? (
              <button
                type="button"
                aria-label={`Repeat mode: ${state.repeatMode ?? 'off'} (L)`}
                title={`Repeat: ${state.repeatMode ?? 'off'} (L)`}
                onClick={onCycleRepeatMode}
                className={`inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[6px] border bg-control/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
                  (state.repeatMode ?? 'off') !== 'off'
                    ? 'border-accent text-accent'
                    : 'border-border/80 text-muted hover:border-cyan hover:text-text'
                }`}
              >
                {state.repeatMode === 'track' ? (
                  <Repeat1 className="h-4.5 w-4.5" aria-hidden="true" />
                ) : (
                  <Repeat className="h-4.5 w-4.5" aria-hidden="true" />
                )}
              </button>
            ) : null}
            {onPlaybackRateChange && onSetLoopStart && onSetLoopEnd && onClearLoop ? (
              <PlaybackOptionsPopover
                playbackRate={state.playbackRate ?? 1}
                abLoop={state.abLoop ?? { startMs: null, endMs: null }}
                progressMs={displayedProgressMs}
                crossfadeSeconds={state.crossfadeSeconds ?? 0}
                onRateChange={onPlaybackRateChange}
                onCrossfadeProfileChange={onCrossfadeProfileChange}
                onSetLoopStart={onSetLoopStart}
                onSetLoopEnd={onSetLoopEnd}
                onClearLoop={onClearLoop}
              />
            ) : null}
            {diagnostics ? (
              <PlaybackDiagnosticsPopover
                diagnostics={diagnostics}
                providerStatus={providerStatus}
                crossfadeSeconds={state.crossfadeSeconds ?? 0}
                isOffline={isOffline}
              />
            ) : null}
            {sleepState && onStartSleepMinutes && onSetSleepEndOfTrack && onCancelSleepTimer ? (
              <SleepTimerPopover
                sleepState={sleepState}
                onStartMinutes={onStartSleepMinutes}
                onSetEndOfTrack={onSetSleepEndOfTrack}
                onCancel={onCancelSleepTimer}
              />
            ) : null}
          </div>

          <div className="hidden items-center gap-2.5 sm:flex">
            <Volume2 className="h-4.5 w-4.5 text-muted" aria-hidden="true" />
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
              className="h-2 w-28 cursor-pointer appearance-none rounded-full bg-control accent-accent sm:w-32"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="w-11 text-right font-mono text-xs tabular-nums text-muted">
            {formatTime(displayedProgressMs)}
          </span>
          <label htmlFor="transport-scrubber" className="sr-only">
            Playback position
          </label>
          <div className="relative flex flex-1 items-center">
            <input
              id="transport-scrubber"
              type="range"
              min={0}
              max={maxDuration}
              step={500}
              value={Math.min(displayedProgressMs, maxDuration)}
              onPointerDown={() => setScrubbingMs(Math.min(progressMs, maxDuration))}
              onChange={(event) => {
                const nextMs = Number(event.target.value);
                setScrubbingMs(nextMs);
              }}
              onPointerUp={(event) => {
                const nextMs = Number((event.currentTarget as HTMLInputElement).value);
                setScrubbingMs(null);
                onSeek(nextMs);
              }}
              onKeyUp={(event) => {
                const nextMs = Number((event.currentTarget as HTMLInputElement).value);
                setScrubbingMs(null);
                onSeek(nextMs);
              }}
              onBlur={() => {
                if (scrubbingMs !== null) {
                  const target = scrubbingMs;
                  setScrubbingMs(null);
                  onSeek(target);
                }
              }}
              className="h-2.5 w-full cursor-pointer appearance-none rounded-full bg-control accent-accent"
            />
            {cuePoints.map((cue) => {
              const pct = Math.min(99, Math.max(1, (cue.positionMs / maxDuration) * 100));
              return (
                <button
                  key={cue.id}
                  type="button"
                  title={`${cue.label}`}
                  aria-label={`Jump to cue ${cue.label}`}
                  onClick={() => onSeek(cue.positionMs)}
                  style={{ left: `${pct}%` }}
                  className="absolute top-1/2 h-4 w-1 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-cyan shadow-[0_0_6px_rgba(77,201,230,0.85)] transition-transform hover:scale-y-125"
                />
              );
            })}
          </div>
          <span className="w-11 font-mono text-xs tabular-nums text-muted">
            {formatTime(durationMs || (currentTrack?.durationMs ?? 0))}
          </span>
        </div>
      </div>
    </footer>
  );
}
