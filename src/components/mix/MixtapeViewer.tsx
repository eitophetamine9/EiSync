'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Copy,
  Disc3,
  FileText,
  ListPlus,
  Play,
  X,
} from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import {
  extractPlayableYouTubeId,
  formatMixtapePlainTracklist,
  summarizeMixtapeTelemetry,
} from '@/lib/mixtapeHelpers';
import type { Track } from '@/types/track';

const MIXTAPE_CLONE_STORAGE_KEY = 'eisync_pending_mixtape_clone';

interface MixtapeViewerProps {
  title: string;
  slug: string;
  tracks: Track[];
  createdAt: string;
}

export function MixtapeViewer({ title, slug, tracks, createdAt }: MixtapeViewerProps) {
  const router = useRouter();
  const [copiedMode, setCopiedMode] = useState<'link' | 'tracklist' | null>(null);
  const [previewTrack, setPreviewTrack] = useState<{ title: string; artist: string; videoId: string } | null>(
    null,
  );
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useLayoutEffect(() => {
    return () => {
      setPreviewTrack(null);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const summary = useMemo(() => summarizeMixtapeTelemetry(tracks), [tracks]);
  const totalMinutes = Math.max(1, Math.round(summary.totalDurationMs / 60_000));
  const formattedDate = useMemo(() => {
    const parsed = new Date(createdAt);
    if (Number.isNaN(parsed.getTime())) {
      return '';
    }
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeZone: 'UTC',
    }).format(parsed);
  }, [createdAt]);

  const scheduleCopiedClear = (mode: 'link' | 'tracklist') => {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    setCopiedMode(mode);
    copyTimerRef.current = setTimeout(() => {
      setCopiedMode(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const handleCloneToDeck = () => {
    setPreviewTrack(null);
    try {
      window.localStorage.setItem(
        MIXTAPE_CLONE_STORAGE_KEY,
        JSON.stringify({ title, tracks, slug }),
      );
    } catch {
      void 0;
    }
    router.push('/deck?cloneMixtape=1');
  };

  const handleCopyUrl = () => {
    void navigator.clipboard
      ?.writeText(window.location.href)
      .then(() => scheduleCopiedClear('link'))
      .catch(() => undefined);
  };

  const handleCopyTracklist = () => {
    const plain = formatMixtapePlainTracklist(title, tracks);
    void navigator.clipboard
      ?.writeText(plain)
      .then(() => scheduleCopiedClear('tracklist'))
      .catch(() => undefined);
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <span className="font-mono text-[11px] tracking-wider text-cyan uppercase">
            Shared EiSync Mixtape · {summary.trackCount} Tracks · ~{totalMinutes} min
            {summary.avgBpm ? ` · Avg ${summary.avgBpm} BPM` : ''}
            {summary.avgEnergyPct !== null ? ` · E:${summary.avgEnergyPct}%` : ''}
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            {title}
          </h1>
          {formattedDate ? (
            <p className="mt-1 font-mono text-xs text-muted">Published {formattedDate}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyTracklist}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3 font-mono text-xs text-text transition-colors hover:border-cyan hover:text-cyan"
          >
            {copiedMode === 'tracklist' ? (
              <Check className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
            ) : (
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copiedMode === 'tracklist' ? 'Copied Tracklist' : 'Copy Tracklist'}
          </button>
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3.5 font-mono text-xs text-text transition-colors hover:border-cyan hover:text-cyan"
          >
            {copiedMode === 'link' ? (
              <Check className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copiedMode === 'link' ? 'Copied Link' : 'Copy Link'}
          </button>
          <button
            type="button"
            onClick={handleCloneToDeck}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[2px] bg-accent px-4 font-mono text-xs font-semibold text-on-accent uppercase transition-opacity hover:opacity-90"
          >
            <ListPlus className="h-4 w-4" aria-hidden="true" />
            Clone to Studio Deck
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      {previewTrack ? (
        <div className="overflow-hidden rounded-[2px] border border-cyan/60 bg-deck">
          <div className="flex items-center justify-between border-b border-border px-3.5 py-2">
            <span className="truncate font-mono text-xs text-cyan">
              Previewing: {previewTrack.artist} — {previewTrack.title}
            </span>
            <button
              type="button"
              onClick={() => setPreviewTrack(null)}
              aria-label="Close track preview"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-muted hover:text-text"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="aspect-video w-full bg-canvas">
            <iframe
              title={`Preview ${previewTrack.title}`}
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(previewTrack.videoId)}?autoplay=1`}
              allow="autoplay; encrypted-media"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        </div>
      ) : null}

      <ol className="flex flex-col divide-y divide-border rounded-[2px] border border-border bg-deck/80">
        {tracks.map((track, idx) => {
          const ytId = extractPlayableYouTubeId(track);
          const isPreviewing = Boolean(ytId && previewTrack?.videoId === ytId);
          return (
            <li
              key={`${track.id}-${idx}`}
              className={`flex items-center justify-between gap-3 px-4 py-3 ${
                isPreviewing ? 'bg-cyan/10' : ''
              }`}
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="w-6 shrink-0 font-mono text-xs text-muted tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[2px] border border-border bg-control">
                  {track.artworkUrl ? (
                    <Image
                      src={track.artworkUrl}
                      alt={`${track.title} cover`}
                      width={40}
                      height={40}
                      unoptimized
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted">
                      <Disc3 className="h-4 w-4" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <SourceBadge source={track.source} compact />
                    <span className="truncate text-sm font-medium text-text">{track.title}</span>
                  </div>
                  <p className="truncate text-xs text-muted">{track.artist}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="hidden items-center gap-3 font-mono text-[11px] text-muted tabular-nums sm:flex">
                  <span>{track.bpm ? `${Math.round(track.bpm)} BPM` : '-- BPM'}</span>
                  <span className="text-cyan">
                    {track.energy !== null ? `E:${Math.round(track.energy * 100)}%` : 'E:--'}
                  </span>
                </div>
                {ytId ? (
                  <button
                    type="button"
                    aria-label={`Preview ${track.title}`}
                    onClick={() =>
                      setPreviewTrack(
                        isPreviewing
                          ? null
                          : { title: track.title, artist: track.artist, videoId: ytId },
                      )
                    }
                    className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border transition-colors ${
                      isPreviewing
                        ? 'border-cyan bg-cyan/20 text-cyan'
                        : 'border-border bg-control text-muted hover:border-accent hover:text-accent'
                    }`}
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
