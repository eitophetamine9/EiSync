'use client';

import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Copy, Disc3, ListPlus } from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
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
  const [copied, setCopied] = useState(false);

  const handleCloneToDeck = () => {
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
    void navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <span className="font-mono text-[11px] tracking-wider text-cyan uppercase">
            Shared EiSync Mixtape · {tracks.length} Tracks
          </span>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted">
            Published {new Date(createdAt).toLocaleDateString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyUrl}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3.5 font-mono text-xs text-text transition-colors hover:border-cyan hover:text-cyan"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied Link' : 'Copy Link'}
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

      <ol className="flex flex-col divide-y divide-border rounded-[2px] border border-border bg-deck/80">
        {tracks.map((track, idx) => (
          <li
            key={`${track.id}-${idx}`}
            className="flex items-center justify-between gap-3 px-4 py-3"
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
            <div className="hidden items-center gap-3 font-mono text-[11px] text-muted tabular-nums sm:flex">
              <span>{track.bpm ? `${Math.round(track.bpm)} BPM` : '-- BPM'}</span>
              <span className="text-cyan">
                {track.energy !== null ? `E:${Math.round(track.energy * 100)}%` : 'E:--'}
              </span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
