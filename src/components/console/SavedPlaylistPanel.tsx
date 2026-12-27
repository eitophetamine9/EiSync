'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  ArrowUpDown,
  Bookmark,
  Check,
  Copy,
  CopyPlus,
  Disc3,
  Download,
  FileSpreadsheet,
  FolderPlus,
  ListPlus,
  Pencil,
  Play,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import { analyzeCrateHealth } from '@/lib/crateHealthAnalyzer';
import { exportPlaylistToCsv, exportPlaylistToM3u } from '@/lib/playlistFormats';
import { sortPlaylistTracks, type PlaylistSortKey } from '@/lib/playlistUtils';
import type { Track } from '@/types/track';

interface SavedPlaylistPanelProps {
  tracks: Track[];
  playlistNames?: string[];
  activePlaylistName?: string;
  onSelectPlaylist?: (name: string) => void;
  onCreatePlaylist?: (name: string) => void;
  onRenamePlaylist?: (fromName: string, toName: string) => void;
  onDeletePlaylist?: (name: string) => void;
  onDuplicatePlaylist?: (name: string) => void;
  onShareMixtape?: (title: string, tracks: Track[]) => Promise<string | null>;
  onOpenMyMixtapes?: () => void;
  onCleanDuplicates?: () => void;
  onResolveBrokenLinks?: (trackIds: string[]) => Promise<void>;
  unembeddableIds?: ReadonlySet<string>;
  onPlayTrack: (track: Track) => void;
  onRemoveTrack: (track: Track) => void;
  onLoadAllToDeck: () => void;
}

export function SavedPlaylistPanel({
  tracks,
  playlistNames = ['My Playlist'],
  activePlaylistName = 'My Playlist',
  onSelectPlaylist,
  onCreatePlaylist,
  onRenamePlaylist,
  onDeletePlaylist,
  onDuplicatePlaylist,
  onShareMixtape,
  onOpenMyMixtapes,
  onCleanDuplicates,
  onResolveBrokenLinks,
  unembeddableIds,
  onPlayTrack,
  onRemoveTrack,
  onLoadAllToDeck,
}: SavedPlaylistPanelProps) {
  const [copiedMode, setCopiedMode] = useState<'text' | 'csv' | 'share' | null>(null);
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState('');
  const [renameDraft, setRenameDraft] = useState('');
  const [filterText, setFilterText] = useState('');
  const [sortKey, setSortKey] = useState<PlaylistSortKey>('added');
  const [sharing, setSharing] = useState(false);
  const [resolvingBroken, setResolvingBroken] = useState(false);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const crateHealth = analyzeCrateHealth(tracks, unembeddableIds);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const flashCopied = (mode: 'text' | 'csv' | 'share') => {
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    setCopiedMode(mode);
    copyTimerRef.current = setTimeout(() => {
      setCopiedMode(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const handleCreateSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned || !onCreatePlaylist) {
      return;
    }
    onCreatePlaylist(cleaned);
    setNewName('');
    setCreating(false);
  };

  const handleRenameSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleaned = renameDraft.trim();
    if (!cleaned || cleaned === activePlaylistName || !onRenamePlaylist) {
      setRenaming(false);
      return;
    }
    onRenamePlaylist(activePlaylistName, cleaned);
    setRenameDraft('');
    setRenaming(false);
  };

  const handleShareClick = async () => {
    if (!onShareMixtape || tracks.length === 0 || sharing) {
      return;
    }
    setSharing(true);
    setShareStatus(null);
    try {
      const url = await onShareMixtape(activePlaylistName, tracks);
      if (url) {
        await navigator.clipboard?.writeText(url).catch(() => undefined);
        flashCopied('share');
        setShareStatus(`Mixtape link copied: ${url}`);
      } else {
        setShareStatus('Could not publish mixtape link right now.');
      }
    } finally {
      setSharing(false);
    }
  };

  const normalizedFilter = filterText.trim().toLowerCase();
  const displayedTracks = sortPlaylistTracks(
    normalizedFilter
      ? tracks.filter(
          (item) =>
            item.title.toLowerCase().includes(normalizedFilter) ||
            item.artist.toLowerCase().includes(normalizedFilter),
        )
      : tracks,
    sortKey,
  );

  const handleCopyTracklist = () => {
    const text = tracks
      .map((item, idx) => `${idx + 1}. ${item.artist} - ${item.title}`)
      .join('\n');
    void navigator.clipboard?.writeText(text).then(() => {
      flashCopied('text');
    });
  };

  const handleCopyCsv = () => {
    const csv = exportPlaylistToCsv(tracks);
    void navigator.clipboard?.writeText(csv).then(() => {
      flashCopied('csv');
    });
  };

  const handleDownloadM3u = () => {
    const content = exportPlaylistToM3u(tracks, activePlaylistName);
    const blob = new Blob([content], { type: 'audio/x-mpegurl;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${activePlaylistName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'eisync'}.m3u`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-control/70 p-2">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <label htmlFor="playlist-crate-select" className="sr-only">
            Select playlist
          </label>
          <select
            id="playlist-crate-select"
            value={activePlaylistName}
            onChange={(event) => onSelectPlaylist?.(event.target.value)}
            className="min-h-8 min-w-0 flex-1 rounded-[2px] border border-border bg-deck px-2 font-mono text-xs text-text focus:border-cyan focus:outline-none"
          >
            {playlistNames.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1">
          {onOpenMyMixtapes ? (
            <button
              type="button"
              onClick={onOpenMyMixtapes}
              title="Manage published mixtapes"
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-deck px-2 font-mono text-[11px] text-accent transition-colors hover:border-accent"
            >
              <Disc3 className="h-3.5 w-3.5" aria-hidden="true" />
              Mixes
            </button>
          ) : null}
          {onCreatePlaylist ? (
            <button
              type="button"
              onClick={() => {
                setRenaming(false);
                setCreating((prev) => !prev);
              }}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-deck px-2 font-mono text-[11px] text-cyan transition-colors hover:border-cyan"
            >
              <FolderPlus className="h-3.5 w-3.5" aria-hidden="true" />
              New
            </button>
          ) : null}
          {onRenamePlaylist ? (
            <button
              type="button"
              aria-label={`Rename playlist ${activePlaylistName}`}
              title="Rename playlist"
              onClick={() => {
                setCreating(false);
                setRenameDraft(activePlaylistName);
                setRenaming((prev) => !prev);
              }}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted transition-colors hover:border-cyan hover:text-text"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          {onDuplicatePlaylist ? (
            <button
              type="button"
              aria-label={`Duplicate playlist ${activePlaylistName}`}
              title="Duplicate playlist"
              onClick={() => onDuplicatePlaylist(activePlaylistName)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted transition-colors hover:border-cyan hover:text-text"
            >
              <CopyPlus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          {onDeletePlaylist && playlistNames.length > 1 ? (
            <button
              type="button"
              aria-label={`Delete playlist ${activePlaylistName}`}
              title="Delete playlist"
              onClick={() => onDeletePlaylist(activePlaylistName)}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted transition-colors hover:border-accent hover:text-accent"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      {!crateHealth.isHealthy && tracks.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-accent/45 bg-accent/10 px-3 py-2 text-[11px]">
          <span className="font-mono text-text">
            Crate Health:{' '}
            {crateHealth.duplicateIds.length > 0 ? (
              <strong className="text-accent">{crateHealth.duplicateIds.length} duplicate(s)</strong>
            ) : null}
            {crateHealth.duplicateIds.length > 0 && crateHealth.brokenTrackIds.length > 0 ? ' · ' : null}
            {crateHealth.brokenTrackIds.length > 0 ? (
              <strong className="text-cyan">{crateHealth.brokenTrackIds.length} broken link(s)</strong>
            ) : null}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {crateHealth.duplicateIds.length > 0 && onCleanDuplicates ? (
              <button
                type="button"
                onClick={onCleanDuplicates}
                className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-[2px] bg-accent px-2 py-0.5 font-mono text-[10px] font-semibold text-on-accent hover:opacity-90"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Deduplicate
              </button>
            ) : null}
            {crateHealth.brokenTrackIds.length > 0 && onResolveBrokenLinks ? (
              <button
                type="button"
                disabled={resolvingBroken}
                onClick={async () => {
                  setResolvingBroken(true);
                  try {
                    await onResolveBrokenLinks(crateHealth.brokenTrackIds);
                  } finally {
                    setResolvingBroken(false);
                  }
                }}
                className="inline-flex min-h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-cyan/50 bg-deck px-2 py-0.5 font-mono text-[10px] text-cyan hover:border-cyan disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${resolvingBroken ? 'animate-spin' : ''}`} aria-hidden="true" />
                {resolvingBroken ? 'Repairing...' : 'Repair Links'}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {renaming ? (
        <form onSubmit={handleRenameSubmit} className="flex gap-1.5">
          <input
            type="text"
            value={renameDraft}
            onChange={(event) => setRenameDraft(event.target.value)}
            placeholder="New playlist name"
            maxLength={60}
            className="min-h-9 min-w-0 flex-1 rounded-[2px] border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={!renameDraft.trim()}
            className="min-h-9 cursor-pointer rounded-[2px] bg-cyan px-3 font-mono text-[11px] font-semibold text-canvas disabled:opacity-45"
          >
            Rename
          </button>
        </form>
      ) : null}

      {creating ? (
        <form onSubmit={handleCreateSubmit} className="flex gap-1.5">
          <input
            type="text"
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="Playlist name (e.g. Late Drive)"
            maxLength={60}
            className="min-h-9 min-w-0 flex-1 rounded-[2px] border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={!newName.trim()}
            className="min-h-9 cursor-pointer rounded-[2px] bg-accent px-3 font-mono text-[11px] font-semibold text-on-accent disabled:opacity-45"
          >
            Create
          </button>
        </form>
      ) : null}

      {tracks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[2px] border border-dashed border-border p-6 text-center text-xs text-muted">
          <Bookmark className="h-5 w-5 text-cyan" aria-hidden="true" />
          <p className="font-medium text-text">&ldquo;{activePlaylistName}&rdquo; is empty.</p>
          <p>
            Press{' '}
            <kbd className="rounded-[2px] border border-border bg-control px-1.5 py-0.5 font-mono text-[10px] text-cyan">
              P
            </kbd>{' '}
            or click the bookmark icon on any track to keep it here.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={onLoadAllToDeck}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] bg-accent px-3 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
            >
              <ListPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Queue ({tracks.length})
            </button>

            <div className="flex flex-wrap items-center gap-1.5">
              {onShareMixtape ? (
                <button
                  type="button"
                  disabled={sharing}
                  onClick={() => void handleShareClick()}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-cyan/50 bg-cyan/10 px-2 font-mono text-[10px] text-cyan transition-colors hover:bg-cyan hover:text-canvas disabled:opacity-50"
                >
                  {copiedMode === 'share' ? (
                    <Check className="h-3 w-3" aria-hidden="true" />
                  ) : (
                    <Share2 className="h-3 w-3" aria-hidden="true" />
                  )}
                  {sharing ? 'Publishing…' : copiedMode === 'share' ? 'Copied' : 'Share'}
                </button>
              ) : null}
              <button
                type="button"
                onClick={handleDownloadM3u}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-control px-2 font-mono text-[10px] text-text transition-colors hover:border-accent hover:text-accent"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                M3U
              </button>
              <button
                type="button"
                onClick={handleCopyCsv}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-control px-2 font-mono text-[10px] text-text transition-colors hover:border-cyan hover:text-cyan"
              >
                {copiedMode === 'csv' ? (
                  <Check className="h-3 w-3 text-cyan" aria-hidden="true" />
                ) : (
                  <FileSpreadsheet className="h-3 w-3" aria-hidden="true" />
                )}
                CSV
              </button>
              <button
                type="button"
                onClick={handleCopyTracklist}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-control px-2 font-mono text-[10px] text-text transition-colors hover:border-cyan hover:text-cyan"
              >
                {copiedMode === 'text' ? (
                  <Check className="h-3 w-3 text-cyan" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                Copy
              </button>
            </div>
          </div>

          {shareStatus ? (
            <p role="status" className="truncate font-mono text-[11px] text-cyan">
              {shareStatus}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="text"
                value={filterText}
                onChange={(event) => setFilterText(event.target.value)}
                placeholder="Filter crate tracks..."
                className="min-h-8 w-full rounded-[2px] border border-border bg-control pl-7 pr-2 font-mono text-[11px] text-text placeholder:text-muted focus:border-cyan focus:outline-none"
              />
            </div>
            <label className="inline-flex items-center gap-1 rounded-[2px] border border-border bg-control px-2 font-mono text-[10px] text-muted">
              <ArrowUpDown className="h-3 w-3 text-cyan" aria-hidden="true" />
              <select
                aria-label="Sort playlist tracks"
                value={sortKey}
                onChange={(event) => setSortKey(event.target.value as PlaylistSortKey)}
                className="min-h-8 bg-transparent font-mono text-[11px] text-text focus:outline-none"
              >
                <option value="added">Added</option>
                <option value="bpm_asc">BPM ↑</option>
                <option value="bpm_desc">BPM ↓</option>
                <option value="energy_desc">Energy ↓</option>
                <option value="artist_asc">Artist A-Z</option>
              </select>
            </label>
          </div>

          <ol
            data-lenis-prevent
            className="console-scroll flex max-h-96 flex-col divide-y divide-border overflow-y-auto rounded-[2px] border border-border bg-control/60"
          >
            {displayedTracks.map((track) => (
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
        </>
      )}
    </div>
  );
}
