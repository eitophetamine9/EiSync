'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Bookmark, Check, Copy, Disc3, ListPlus, Play, Trash2 } from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import type { Track } from '@/types/track';

interface SavedPlaylistPanelProps {
  tracks: Track[];
  onPlayTrack: (track: Track) => void;
  onRemoveTrack: (track: Track) => void;
  onLoadAllToDeck: () => void;
}

export function SavedPlaylistPanel({
  tracks,
  onPlayTrack,
  onRemoveTrack,
  onLoadAllToDeck,
}: SavedPlaylistPanelProps) {
  const [copied, setCopied] = useState(false);

  if (tracks.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-[2px] border border-dashed border-border p-6 text-center text-xs text-muted">
        <Bookmark className="h-5 w-5 text-cyan" aria-hidden="true" />
        <p>Your saved playlist is empty.</p>
        <p>
          Press <kbd className="rounded-[2px] border border-border bg-control px-1.5 py-0.5 font-mono text-[10px] text-cyan">P</kbd> or click the bookmark icon on any track to keep it here.
        </p>
      </div>
    );
  }

  const handleCopyTracklist = () => {
    const text = tracks
      .map((item, idx) => `${idx + 1}. ${item.artist} - ${item.title}`)
      .join('\n');
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onLoadAllToDeck}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
        >
          <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
          Queue Playlist ({tracks.length})
        </button>

        <button
          type="button"
          onClick={handleCopyTracklist}
          className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 font-mono text-[11px] text-text transition-colors hover:border-cyan hover:text-cyan"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              Copy List
            </>
          )}
        </button>
      </div>

      <ol
        data-lenis-prevent
        className="console-scroll flex max-h-96 flex-col divide-y divide-border overflow-y-auto rounded-[2px] border border-border bg-control/60"
      >
        {tracks.map((track) => (
          <li
            key={track.id}
            className="flex items-center justify-between gap-2.5 px-3 py-2 transition-colors hover:bg-deck/70"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-[2px] border border-border bg-deck">
                {track.artworkUrl ? (
                  <Image
                    src={track.artworkUrl}
                    alt={`${track.title} cover`}
                    width={32}
                    height={32}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-muted">
                    <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <SourceBadge source={track.source} compact />
                  <span className="truncate text-xs font-medium text-text">{track.title}</span>
                </div>
                <p className="truncate text-[11px] text-muted">{track.artist}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label={`Play ${track.title}`}
                onClick={() => onPlayTrack(track)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-accent hover:border-accent"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label={`Remove ${track.title} from playlist`}
                onClick={() => onRemoveTrack(track)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted hover:border-danger hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
