'use client';

import { useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { CuePointsBar } from '@/components/console/CuePointsBar';
import { SourceBadge } from '@/components/ui/SourceBadge';
import { findActiveLyricIndex, parseSyncedLrc, type SyncedLyricLine } from '@/lib/lrcParser';
import type { Track, TrackCuePoint } from '@/types/track';

interface LyricsTelemetryPanelProps {
  currentTrack: Track | null;
  progressMs?: number;
  cuePoints?: TrackCuePoint[];
  onAddCue?: (positionMs: number, label: string) => void;
  onJumpCue?: (positionMs: number) => void;
  onDeleteCue?: (cueId: string) => void;
}

interface LyricsResponse {
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

interface LyricsRecordState {
  trackId: string;
  text: string | null;
  syncedLines: SyncedLyricLine[];
}

export function LyricsTelemetryPanel({
  currentTrack,
  progressMs = 0,
  cuePoints = [],
  onAddCue,
  onJumpCue,
  onDeleteCue,
}: LyricsTelemetryPanelProps) {
  const [lyricsState, setLyricsState] = useState<LyricsRecordState | null>(null);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('sm');
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!currentTrack) {
      return;
    }

    let active = true;
    const controller = new AbortController();
    const trackId = currentTrack.id;
    const params = new URLSearchParams({
      title: currentTrack.title,
      artist: currentTrack.artist,
    });

    void fetch(`/api/tracks/lyrics?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) {
          return null;
        }
        return (await res.json()) as LyricsResponse;
      })
      .then((data) => {
        if (!active) {
          return;
        }
        setLyricsState({
          trackId,
          text: data?.plainLyrics?.trim() || null,
          syncedLines: parseSyncedLrc(data?.syncedLyrics),
        });
      })
      .catch(() => {
        if (active && !controller.signal.aborted) {
          setLyricsState({ trackId, text: null, syncedLines: [] });
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [currentTrack]);

  const loading = lyricsState?.trackId !== currentTrack?.id;
  const lyrics = !loading ? lyricsState?.text ?? null : null;
  const syncedLines = !loading ? (lyricsState?.syncedLines ?? []) : [];
  const activeLineIndex = findActiveLyricIndex(syncedLines, progressMs);

  useEffect(() => {
    activeLineRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [activeLineIndex]);

  if (!currentTrack) {
    return (
      <div className="rounded-[2px] border border-dashed border-border p-6 text-center text-xs text-muted">
        Start playback on any track to inspect track telemetry and lyrics.
      </div>
    );
  }

  const energyPct =
    currentTrack.energy !== null ? `${Math.round(currentTrack.energy * 100)}%` : '—';
  const fontClass =
    fontSize === 'lg' ? 'text-base' : fontSize === 'md' ? 'text-sm' : 'text-xs';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-control/85 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-medium text-text">{currentTrack.title}</span>
          <SourceBadge source={currentTrack.source} compact />
        </div>
        <p className="truncate text-xs text-muted">{currentTrack.artist}</p>
        <div className="mt-1 flex flex-wrap gap-2 font-mono text-[11px] tabular-nums">
          <span className="rounded-[2px] border border-border bg-deck px-2 py-0.5 text-cyan">
            ENERGY {energyPct}
          </span>
          <span className="rounded-[2px] border border-border bg-deck px-2 py-0.5 text-accent">
            BPM {currentTrack.bpm ?? '—'}
          </span>
          {currentTrack.moodTags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="rounded-[2px] border border-border bg-deck px-2 py-0.5 text-muted"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      {onAddCue && onJumpCue && onDeleteCue ? (
        <CuePointsBar
          cues={cuePoints}
          progressMs={progressMs}
          onAddCue={onAddCue}
          onJumpCue={onJumpCue}
          onDeleteCue={onDeleteCue}
        />
      ) : null}

      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted uppercase">
        <span className="inline-flex items-center gap-1.5">
          <FileText className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
          <span>{syncedLines.length > 0 ? 'Synced Lyrics' : 'Lyrics'}</span>
        </span>
        <div className="flex items-center gap-1">
          {(['sm', 'md', 'lg'] as const).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setFontSize(sz)}
              className={`cursor-pointer rounded-[2px] border px-1.5 py-0.5 text-[9px] uppercase ${
                fontSize === sz
                  ? 'border-cyan bg-cyan/15 text-cyan'
                  : 'border-border bg-control text-muted hover:text-text'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      <div
        data-lenis-prevent
        className={`console-scroll max-h-96 overflow-y-auto rounded-[2px] border border-border bg-control/60 p-3 leading-relaxed text-text ${fontClass}`}
      >
        {loading ? (
          <span className="font-mono text-muted">Searching lyrics index...</span>
        ) : syncedLines.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            {syncedLines.map((line, idx) => {
              const isCurrent = idx === activeLineIndex;
              return (
                <button
                  key={`${line.timeMs}-${idx}`}
                  ref={isCurrent ? activeLineRef : null}
                  type="button"
                  onClick={() => onJumpCue?.(line.timeMs)}
                  className={`cursor-pointer rounded-[2px] px-1.5 py-0.5 text-left transition-colors ${
                    isCurrent
                      ? 'bg-cyan/15 font-semibold text-cyan'
                      : 'text-muted hover:bg-deck/70 hover:text-text'
                  }`}
                >
                  {line.text}
                </button>
              );
            })}
          </div>
        ) : lyrics ? (
          <div className="whitespace-pre-wrap">{lyrics}</div>
        ) : (
          <span className="text-muted">
            No synced or plain lyrics found for this track (instrumental or unindexed upload).
          </span>
        )}
      </div>
    </div>
  );
}
