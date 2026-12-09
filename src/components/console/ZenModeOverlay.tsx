'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Disc3, Maximize2, Pause, Play, SkipBack, SkipForward, X } from 'lucide-react';
import { SonicWaveVisualizer } from '@/components/ui/SonicWaveVisualizer';
import { findActiveLyricIndex, parseSyncedLrc, type SyncedLyricLine } from '@/lib/lrcParser';
import type { Track } from '@/types/track';

interface ZenModeOverlayProps {
  open: boolean;
  currentTrack: Track | null;
  isPlaying: boolean;
  progressMs: number;
  durationMs: number;
  onTogglePlayPause: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onSeek: (positionMs: number) => void;
  onClose: () => void;
}

export function ZenModeOverlay({
  open,
  currentTrack,
  isPlaying,
  progressMs,
  durationMs,
  onTogglePlayPause,
  onNext,
  onPrevious,
  onSeek,
  onClose,
}: ZenModeOverlayProps) {
  const [syncedLines, setSyncedLines] = useState<{ trackId: string; lines: SyncedLyricLine[] }>({
    trackId: '',
    lines: [],
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !currentTrack) {
      return;
    }
    const controller = new AbortController();
    const trackId = currentTrack.id;
    const qs = new URLSearchParams({ title: currentTrack.title, artist: currentTrack.artist });
    void fetch(`/api/tracks/lyrics?${qs.toString()}`, { signal: controller.signal })
      .then(async (res) => (res.ok ? ((await res.json()) as { syncedLyrics?: string | null }) : null))
      .then((data) => {
        if (!controller.signal.aborted) {
          setSyncedLines({ trackId, lines: parseSyncedLrc(data?.syncedLyrics) });
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [currentTrack, open]);

  if (!open) {
    return null;
  }

  const lines = currentTrack && syncedLines.trackId === currentTrack.id ? syncedLines.lines : [];
  const activeIdx = findActiveLyricIndex(lines, progressMs);
  const windowLines =
    lines.length > 0
      ? lines.slice(Math.max(0, activeIdx - 1), Math.max(3, activeIdx + 3))
      : [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zen Theater Mode"
      className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-[radial-gradient(ellipse_at_top,rgba(77,201,230,0.12),transparent_55%),radial-gradient(ellipse_at_bottom,rgba(255,107,26,0.12),transparent_55%),rgba(12,13,16,0.97)] p-5 backdrop-blur-xl sm:p-8"
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 font-mono text-xs tracking-wider text-cyan uppercase">
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          EiSync Zen Mode
        </span>
        <button
          type="button"
          aria-label="Exit Zen Mode"
          onClick={onClose}
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted transition-colors hover:border-accent hover:text-text"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-6 text-center">
        <div className="relative h-48 w-48 overflow-hidden rounded-[4px] border border-accent/60 bg-deck shadow-[0_0_60px_rgba(255,107,26,0.22)] sm:h-64 sm:w-64">
          {currentTrack?.artworkUrl ? (
            <Image
              src={currentTrack.artworkUrl}
              alt={`${currentTrack.title} cover`}
              width={256}
              height={256}
              unoptimized
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-accent">
              <Disc3 className="h-14 w-14" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <h2 className="text-xl font-semibold text-text sm:text-3xl">
            {currentTrack ? currentTrack.title : 'Ready to Play'}
          </h2>
          <p className="text-sm text-muted sm:text-base">
            {currentTrack ? currentTrack.artist : 'Start playback from the deck'}
          </p>
          <div className="mt-2">
            <SonicWaveVisualizer
              active={isPlaying}
              bpm={currentTrack?.bpm ?? null}
              energy={currentTrack?.energy ?? null}
            />
          </div>
        </div>

        {windowLines.length > 0 ? (
          <div className="flex max-w-xl flex-col gap-2 py-2">
            {windowLines.map((line) => {
              const isCurrent = activeIdx >= 0 && lines[activeIdx]?.timeMs === line.timeMs;
              return (
                <button
                  key={`${line.timeMs}-${line.text}`}
                  type="button"
                  onClick={() => onSeek(line.timeMs)}
                  className={`cursor-pointer text-center transition-all ${
                    isCurrent
                      ? 'text-base font-semibold text-cyan sm:text-lg'
                      : 'text-xs text-muted hover:text-text sm:text-sm'
                  }`}
                >
                  {line.text}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      <div className="mx-auto flex w-full max-w-lg flex-col gap-3">
        <input
          type="range"
          aria-label="Zen mode scrubber"
          min={0}
          max={Math.max(durationMs, currentTrack?.durationMs ?? 0, 1)}
          step={500}
          value={Math.min(progressMs, Math.max(durationMs, currentTrack?.durationMs ?? 0, 1))}
          onChange={(event) => onSeek(Number(event.target.value))}
          className="h-2 w-full cursor-pointer appearance-none rounded-full bg-control accent-accent"
        />
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous track"
            onClick={onPrevious}
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-text hover:border-cyan"
          >
            <SkipBack className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={isPlaying ? 'Pause' : 'Play'}
            onClick={onTogglePlayPause}
            className="inline-flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-accent text-on-accent shadow-[0_0_24px_rgba(255,107,26,0.35)]"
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
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-text hover:border-cyan"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
