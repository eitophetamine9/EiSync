'use client';

import { memo, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Ban,
  Bookmark,
  CheckSquare,
  GripVertical,
  BookmarkCheck,
  Check,
  Copy,
  Disc3,
  Download,
  History,
  ListMusic,
  ListStart,
  Maximize2,
  Pin,
  PinOff,
  Play,
  RotateCw,
  Search,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { EnergyArcChart } from '@/components/console/EnergyArcChart';
import { EqualizerBars } from '@/components/ui/EqualizerBars';
import { SonicWaveVisualizer } from '@/components/ui/SonicWaveVisualizer';
import { SourceBadge } from '@/components/ui/SourceBadge';
import {
  formatSetlistCsv,
  formatSetlistMarkdown,
  groupHistoryByDay,
  type HistoryJournalEntry,
} from '@/lib/setlistExport';
import { analyzeQueueTransitions } from '@/lib/transitionAnalyzer';
import type { ArcMode, BehaviorSignalKind, QueuedTrack } from '@/types/queue';
import type { Track } from '@/types/track';

interface LiveQueuePanelProps {
  queue: QueuedTrack[];
  arcMode?: ArcMode;
  currentTrack?: Track | null;
  isPlaying?: boolean;
  history?: Track[];
  historyJournal?: HistoryJournalEntry[];
  selectedIndex: number;
  highlighted?: boolean;
  likedTrackIds?: ReadonlySet<string>;
  dislikedTrackIds?: ReadonlySet<string>;
  savedPlaylistIds?: ReadonlySet<string>;
  pinnedTrackIds?: ReadonlySet<string>;
  changedTrackIds?: ReadonlySet<string>;
  canUndoQueue?: boolean;
  lastUndoReason?: string | null;
  onSelectIndex: (index: number) => void;
  onPlayQueueIndex: (index: number) => void;
  onMoveItem: (fromIndex: number, toIndex: number) => void;
  onRerollQueue: () => void;
  onTogglePinTrack?: (trackId: string, index: number) => void;
  onRemoveQueueItem?: (index: number) => void;
  onBulkRemoveQueueItems?: (indices: number[]) => void;
  onBulkSaveTracks?: (tracks: Track[]) => void;
  onUndoQueueChange?: () => void;
  onSignalTrack?: (track: Track, kind: BehaviorSignalKind) => void;
  onToggleSaveTrack?: (track: Track) => void;
  onReplayHistory?: (track: Track) => void;
  onPlayNextHistory?: (track: Track) => void;
  onMoreLikeThis?: (track: Track) => void;
  onBlockArtist?: (artist: string) => void;
  onOpenZenMode?: () => void;
}

function LiveQueuePanelComponent({
  queue,
  arcMode = 'steady',
  currentTrack = null,
  isPlaying = false,
  history = [],
  historyJournal = [],
  selectedIndex,
  highlighted = false,
  likedTrackIds,
  dislikedTrackIds,
  savedPlaylistIds,
  pinnedTrackIds,
  changedTrackIds,
  canUndoQueue = false,
  lastUndoReason = null,
  onSelectIndex,
  onPlayQueueIndex,
  onMoveItem,
  onRerollQueue,
  onTogglePinTrack,
  onRemoveQueueItem,
  onBulkRemoveQueueItems,
  onBulkSaveTracks,
  onUndoQueueChange,
  onSignalTrack,
  onToggleSaveTrack,
  onReplayHistory,
  onPlayNextHistory,
  onMoreLikeThis,
  onBlockArtist,
  onOpenZenMode,
}: LiveQueuePanelProps) {
  const [viewMode, setViewMode] = useState<'queue' | 'history'>('queue');
  const [arcOpen, setArcOpen] = useState(false);
  const [expandedBreakdownId, setExpandedBreakdownId] = useState<string | null>(null);
  const [queueFilter, setQueueFilter] = useState('');
  const [historyFilter, setHistoryFilter] = useState('');
  const [copiedSetlist, setCopiedSetlist] = useState(false);
  const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [checkedTrackIds, setCheckedTrackIds] = useState<ReadonlySet<string>>(() => new Set());

  const toggleCheckedTrack = (trackId: string) => {
    setCheckedTrackIds((prev) => {
      const next = new Set(prev);
      if (next.has(trackId)) {
        next.delete(trackId);
      } else {
        next.add(trackId);
      }
      return next;
    });
  };

  const selectedBulkEntries = useMemo(
    () =>
      queue
        .map((item, idx) => ({ item, idx }))
        .filter(({ item }) => checkedTrackIds.has(item.track.id)),
    [checkedTrackIds, queue],
  );

  const effectiveJournal: HistoryJournalEntry[] = useMemo(
    () =>
      historyJournal.length > 0
        ? historyJournal
        : [...history].reverse().map((track) => ({ track, playedAtMs: 0 })),
    [history, historyJournal],
  );

  const filteredJournal = useMemo(() => {
    const q = historyFilter.trim().toLowerCase();
    if (!q) {
      return effectiveJournal;
    }
    return effectiveJournal.filter(
      (entry) =>
        entry.track.title.toLowerCase().includes(q) ||
        entry.track.artist.toLowerCase().includes(q),
    );
  }, [effectiveJournal, historyFilter]);

  const groupedHistory = useMemo(() => groupHistoryByDay(filteredJournal), [filteredJournal]);

  const handleCopySetlistMd = () => {
    const md = formatSetlistMarkdown(effectiveJournal);
    void navigator.clipboard?.writeText(md).then(() => {
      setCopiedSetlist(true);
      setTimeout(() => setCopiedSetlist(false), 1800);
    });
  };

  const handleDownloadSetlistCsv = () => {
    const csv = formatSetlistCsv(effectiveJournal);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `eisync-setlist-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const transitionByToId = useMemo(
    () =>
      new Map(
        analyzeQueueTransitions(currentTrack, queue).map((metric) => [metric.toTrackId, metric]),
      ),
    [currentTrack, queue],
  );

  const normalizedFilter = queueFilter.trim().toLowerCase();
  const visibleQueueEntries = useMemo(
    () =>
      queue
        .map((item, originalIndex) => ({ item, originalIndex }))
        .filter(({ item }) => {
          if (!normalizedFilter) {
            return true;
          }
          return (
            item.track.title.toLowerCase().includes(normalizedFilter) ||
            item.track.artist.toLowerCase().includes(normalizedFilter) ||
            item.track.source.toLowerCase().includes(normalizedFilter) ||
            item.track.moodTags.some((tag) => tag.toLowerCase().includes(normalizedFilter))
          );
        }),
    [normalizedFilter, queue],
  );
  return (
    <section
      data-tour="explainable-queue"
      aria-label="Up Next Queue"
      className={`flex w-full min-w-0 flex-col gap-4 rounded-[8px] border bg-deck/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_20px_50px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-5 transition-colors ${
        highlighted ? 'border-accent' : 'border-border/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3.5">
        <div className="flex items-center gap-1 rounded-[6px] border border-border/70 bg-control/90 p-1">
          <button
            type="button"
            onClick={() => setViewMode('queue')}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[4px] px-3 font-mono text-[11px] uppercase transition-all ${
              viewMode === 'queue'
                ? 'bg-cyan/20 font-semibold text-cyan shadow-[inset_0_0_0_1px_rgba(77,201,230,0.4)]'
                : 'text-muted hover:bg-deck/70 hover:text-text'
            }`}
          >
            <ListMusic className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
            Up Next ({queue.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('history')}
            className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[4px] px-3 font-mono text-[11px] uppercase transition-all ${
              viewMode === 'history'
                ? 'bg-accent/20 font-semibold text-accent shadow-[inset_0_0_0_1px_rgba(255,107,26,0.45)]'
                : 'text-muted hover:bg-deck/70 hover:text-text'
            }`}
          >
            <History className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            History ({effectiveJournal.length})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {canUndoQueue && onUndoQueueChange ? (
            <button
              type="button"
              onClick={onUndoQueueChange}
              title={lastUndoReason ?? 'Undo last queue change (U)'}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border border-cyan/50 bg-cyan/10 px-2.5 py-1.5 font-mono text-[11px] font-medium text-cyan transition-colors hover:bg-cyan hover:text-canvas"
            >
              <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Undo</span>
            </button>
          ) : null}
          <button
            type="button"
            onClick={onRerollQueue}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[6px] border border-border/80 bg-control/90 px-3 py-1.5 text-xs font-medium text-text transition-colors hover:border-accent"
          >
            <RotateCw className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Re-roll
            <kbd className="ml-0.5 hidden rounded-[3px] bg-deck px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline">
              R
            </kbd>
          </button>
        </div>
      </div>

      {currentTrack ? (
        <div className="rim-orange flex items-center justify-between gap-3 rounded-[2px] border border-accent/60 bg-control/85 p-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[2px] border border-accent/60 bg-deck">
              {currentTrack.artworkUrl ? (
                <Image
                  src={currentTrack.artworkUrl}
                  alt={`${currentTrack.title} cover`}
                  width={44}
                  height={44}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-accent">
                  <Disc3 className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <EqualizerBars active={isPlaying} />
                <span className="font-mono text-[10px] font-semibold tracking-wider text-accent uppercase">
                  {isPlaying ? 'Now Playing' : 'Paused'}
                </span>
                <SourceBadge source={currentTrack.source} compact />
              </div>
              <p className="mt-0.5 truncate text-sm font-semibold text-text">
                {currentTrack.title}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="truncate text-xs text-muted">{currentTrack.artist}</p>
                <SonicWaveVisualizer
                  active={isPlaying}
                  bpm={currentTrack.bpm}
                  energy={currentTrack.energy}
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {onOpenZenMode ? (
              <button
                type="button"
                aria-label="Open Zen Mode"
                title="Zen Mode (Z)"
                onClick={onOpenZenMode}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-cyan transition-colors hover:border-cyan"
              >
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            {onMoreLikeThis ? (
              <button
                type="button"
                aria-label="Curate more tracks like current song"
                title="More like this track"
                onClick={() => onMoreLikeThis(currentTrack)}
                className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-[2px] border border-cyan/50 bg-cyan/10 px-2.5 font-mono text-[10px] font-semibold text-cyan transition-colors hover:bg-cyan hover:text-canvas"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">More Like This</span>
              </button>
            ) : null}
            {onToggleSaveTrack ? (
              <button
                type="button"
                aria-label={
                  savedPlaylistIds?.has(currentTrack.id)
                    ? 'Remove current track from playlist'
                    : 'Save current track to playlist'
                }
                onClick={() => onToggleSaveTrack(currentTrack)}
                className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border bg-deck transition-colors ${
                  savedPlaylistIds?.has(currentTrack.id)
                    ? 'border-cyan text-cyan'
                    : 'border-border text-muted hover:border-cyan hover:text-text'
                }`}
              >
                {savedPlaylistIds?.has(currentTrack.id) ? (
                  <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Bookmark className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            ) : null}
            {onSignalTrack ? (
              <>
                <button
                  type="button"
                  aria-label="Like current track"
                  onClick={() => onSignalTrack(currentTrack, 'liked')}
                  className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border bg-deck transition-colors ${
                    likedTrackIds?.has(currentTrack.id)
                      ? 'border-cyan text-cyan'
                      : 'border-border text-muted hover:text-text'
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Dislike current track"
                  onClick={() => onSignalTrack(currentTrack, 'disliked')}
                  className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border bg-deck transition-colors ${
                    dislikedTrackIds?.has(currentTrack.id)
                      ? 'border-accent text-accent'
                      : 'border-border text-muted hover:text-text'
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : null}
            {onBlockArtist && currentTrack.artist ? (
              <button
                type="button"
                aria-label={`Block artist ${currentTrack.artist}`}
                title={`Block ${currentTrack.artist} from future queues`}
                onClick={() => onBlockArtist(currentTrack.artist)}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted transition-colors hover:border-accent hover:text-accent"
              >
                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {viewMode === 'history' ? (
        effectiveJournal.length === 0 ? (
          <div className="rounded-[2px] border border-dashed border-border p-8 text-center text-xs text-muted">
            Played and skipped tracks from this session appear here for one-click replay.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={historyFilter}
                  onChange={(event) => setHistoryFilter(event.target.value)}
                  placeholder="Search history journal..."
                  className="min-h-8 w-full rounded-[2px] border border-border bg-control/80 pl-8 pr-2 font-mono text-xs text-text placeholder:text-muted focus:border-cyan focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={handleCopySetlistMd}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-control px-2.5 font-mono text-[10px] text-text transition-colors hover:border-cyan hover:text-cyan"
              >
                {copiedSetlist ? (
                  <Check className="h-3 w-3 text-cyan" aria-hidden="true" />
                ) : (
                  <Copy className="h-3 w-3" aria-hidden="true" />
                )}
                {copiedSetlist ? 'Copied MD' : 'Copy Setlist'}
              </button>
              <button
                type="button"
                onClick={handleDownloadSetlistCsv}
                className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-control px-2.5 font-mono text-[10px] text-text transition-colors hover:border-accent hover:text-accent"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                CSV
              </button>
            </div>

            <div
              data-lenis-prevent
              className="console-scroll flex flex-col gap-2 lg:max-h-[40rem] lg:overflow-y-auto"
            >
              {groupedHistory.map((group) => (
                <div key={group.label} className="flex flex-col">
                  <div className="mb-1 flex items-center justify-between border-b border-border/60 pb-1 font-mono text-[10px] tracking-wider text-cyan uppercase">
                    <span>{group.label}</span>
                    <span className="text-muted tabular-nums">{group.items.length} tracks</span>
                  </div>
                  <ol className="flex flex-col divide-y divide-border border border-border bg-control/50">
                    {group.items.map((entry, idx) => (
                      <li
                        key={`${entry.track.id}-${entry.playedAtMs}-${idx}`}
                        className="flex items-center justify-between gap-3 p-3 transition-colors hover:bg-deck/60"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <SourceBadge source={entry.track.source} compact />
                            <span className="truncate text-sm font-medium text-text">
                              {entry.track.title}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted">{entry.track.artist}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          {onPlayNextHistory ? (
                            <button
                              type="button"
                              aria-label={`Queue ${entry.track.title} next`}
                              title="Play next"
                              onClick={() => onPlayNextHistory(entry.track)}
                              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-cyan hover:border-cyan"
                            >
                              <ListStart className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                          {onReplayHistory ? (
                            <button
                              type="button"
                              aria-label={`Replay ${entry.track.title}`}
                              onClick={() => onReplayHistory(entry.track)}
                              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-accent hover:border-accent"
                            >
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </div>
        )
      ) : queue.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[2px] border border-dashed border-border p-8 text-center text-xs text-muted">
          <p className="font-medium text-text">No upcoming tracks match the active filters.</p>
          <p>
            Describe a vibe in the command bar above, click Re-roll, or relax your Tuning bounds.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <label htmlFor="live-queue-filter" className="sr-only">
                Filter upcoming queue
              </label>
              <input
                id="live-queue-filter"
                type="text"
                value={queueFilter}
                onChange={(event) => setQueueFilter(event.target.value)}
                placeholder="Filter Up Next by title, artist, mood, or source..."
                className="min-h-9 w-full rounded-[2px] border border-border bg-control/80 pl-8 pr-8 font-mono text-xs text-text placeholder:text-muted focus:border-cyan focus:outline-none"
              />
              {queueFilter ? (
                <button
                  type="button"
                  aria-label="Clear queue filter"
                  onClick={() => setQueueFilter('')}
                  className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[2px] text-muted hover:text-text"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            {queue.length >= 2 ? (
              <button
                type="button"
                aria-expanded={arcOpen}
                onClick={() => setArcOpen((prev) => !prev)}
                className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[2px] border px-2.5 font-mono text-[10px] uppercase transition-colors ${
                  arcOpen
                    ? 'border-cyan bg-cyan/15 text-cyan'
                    : 'border-border bg-control text-muted hover:border-cyan hover:text-text'
                }`}
              >
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                Arc
              </button>
            ) : null}
            {queue.length > 0 && (onBulkRemoveQueueItems || onBulkSaveTracks) ? (
              <button
                type="button"
                aria-pressed={selectMode}
                onClick={() => {
                  setSelectMode((prev) => !prev);
                  setCheckedTrackIds(new Set());
                }}
                className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1 rounded-[2px] border px-2.5 font-mono text-[10px] uppercase transition-colors ${
                  selectMode
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border bg-control text-muted hover:border-accent hover:text-text'
                }`}
              >
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Select
              </button>
            ) : null}
          </div>

          {selectMode ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-accent/40 bg-accent/10 px-3 py-2 text-xs">
              <span className="font-mono text-[11px] text-text">
                {selectedBulkEntries.length} selected
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setCheckedTrackIds(
                      selectedBulkEntries.length === visibleQueueEntries.length
                        ? new Set()
                        : new Set(visibleQueueEntries.map((entry) => entry.item.track.id)),
                    )
                  }
                  className="inline-flex min-h-8 cursor-pointer items-center rounded-[2px] border border-border bg-deck px-2 font-mono text-[10px] text-text hover:border-cyan"
                >
                  {selectedBulkEntries.length === visibleQueueEntries.length
                    ? 'Deselect All'
                    : 'Select All'}
                </button>
                {onBulkSaveTracks ? (
                  <button
                    type="button"
                    disabled={selectedBulkEntries.length === 0}
                    onClick={() => {
                      onBulkSaveTracks(selectedBulkEntries.map((entry) => entry.item.track));
                      setCheckedTrackIds(new Set());
                      setSelectMode(false);
                    }}
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] bg-cyan px-2.5 font-mono text-[10px] font-semibold text-canvas disabled:opacity-40"
                  >
                    <Bookmark className="h-3 w-3" aria-hidden="true" />
                    Save to Crate
                  </button>
                ) : null}
                {onBulkRemoveQueueItems ? (
                  <button
                    type="button"
                    disabled={selectedBulkEntries.length === 0}
                    onClick={() => {
                      onBulkRemoveQueueItems(selectedBulkEntries.map((entry) => entry.idx));
                      setCheckedTrackIds(new Set());
                      setSelectMode(false);
                    }}
                    className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] bg-accent px-2.5 font-mono text-[10px] font-semibold text-on-accent disabled:opacity-40"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Remove ({selectedBulkEntries.length})
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          {arcOpen ? (
            <EnergyArcChart
              queue={queue}
              arcMode={arcMode}
              selectedIndex={selectedIndex}
              onSelectIndex={onSelectIndex}
            />
          ) : null}

          {visibleQueueEntries.length === 0 ? (
            <div className="rounded-[2px] border border-dashed border-border p-6 text-center text-xs text-muted">
              No queued tracks match &ldquo;{queueFilter}&rdquo;.
            </div>
          ) : (
            <ol
              data-lenis-prevent
              className="console-scroll flex flex-col divide-y divide-border/70 overflow-hidden rounded-[6px] border border-border/80 bg-control/55 lg:max-h-[42rem] lg:overflow-y-auto"
            >
              {visibleQueueEntries.map(({ item, originalIndex: index }) => {
                const selected = index === selectedIndex;
                const isNextUp = index === 0;
                const isPinned = Boolean(item.pinned || pinnedTrackIds?.has(item.track.id));
                const transition = transitionByToId.get(item.track.id);
                const isDragTarget = dragOverIndex === index && dragFromIndex !== null && dragFromIndex !== index;

                return (
                  <li
                    key={item.track.id}
                    draggable
                    tabIndex={0}
                    onDragStart={(event) => {
                      setDragFromIndex(index);
                      event.dataTransfer.effectAllowed = 'move';
                      event.dataTransfer.setData('text/plain', String(index));
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = 'move';
                      if (dragOverIndex !== index) {
                        setDragOverIndex(index);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverIndex === index) {
                        setDragOverIndex(null);
                      }
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      const rawFrom = event.dataTransfer.getData('text/plain');
                      const from = dragFromIndex ?? (rawFrom ? Number(rawFrom) : null);
                      if (from !== null && Number.isInteger(from) && from !== index) {
                        onMoveItem(from, index);
                      }
                      setDragFromIndex(null);
                      setDragOverIndex(null);
                    }}
                    onDragEnd={() => {
                      setDragFromIndex(null);
                      setDragOverIndex(null);
                    }}
                    onKeyDown={(event) => {
                      if (event.altKey && event.key === 'ArrowUp' && index > 0) {
                        event.preventDefault();
                        onMoveItem(index, index - 1);
                      } else if (event.altKey && event.key === 'ArrowDown' && index < queue.length - 1) {
                        event.preventDefault();
                        onMoveItem(index, index + 1);
                      }
                    }}
                    onClick={() => onSelectIndex(index)}
                    className={`group flex cursor-pointer flex-col gap-2 px-3.5 py-3 transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-cyan ${
                      isDragTarget
                        ? 'border-t-2 border-t-cyan bg-cyan/10'
                        : selected
                          ? 'bg-deck/95 ring-1 ring-inset ring-accent/80'
                          : isNextUp
                            ? 'border-l-2 border-l-cyan bg-deck/50 hover:bg-deck/75'
                            : 'hover:bg-deck/65'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        {selectMode ? (
                          <input
                            type="checkbox"
                            aria-label={`Select ${item.track.title}`}
                            checked={checkedTrackIds.has(item.track.id)}
                            onClick={(event) => event.stopPropagation()}
                            onChange={() => toggleCheckedTrack(item.track.id)}
                            className="h-4 w-4 shrink-0 cursor-pointer accent-[#4DC9E6]"
                          />
                        ) : (
                          <GripVertical
                            className="hidden h-3.5 w-3.5 shrink-0 cursor-grab text-muted/60 group-hover:text-cyan sm:block"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`w-5 shrink-0 font-mono text-[11px] tabular-nums ${
                            isNextUp ? 'font-semibold text-cyan' : 'text-muted'
                          }`}
                        >
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[4px] border border-border/80 bg-deck">
                          {item.track.artworkUrl ? (
                            <Image
                              src={item.track.artworkUrl}
                              alt={`${item.track.title} cover`}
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
                          <div className="flex items-center gap-1.5">
                            {isNextUp ? (
                              <span className="shrink-0 rounded-[3px] bg-cyan/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-cyan uppercase">
                                Next
                              </span>
                            ) : null}
                            {isPinned ? (
                              <span className="shrink-0 rounded-[3px] bg-accent/20 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-accent uppercase">
                                Pinned
                              </span>
                            ) : null}
                            {changedTrackIds?.has(item.track.id) ? (
                              <span className="shrink-0 rounded-[3px] border border-cyan/40 bg-cyan/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold tracking-wider text-cyan uppercase">
                                Updated
                              </span>
                            ) : null}
                            <span className="truncate text-sm font-semibold text-text">
                              {item.track.title}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                            <span className="truncate font-medium text-muted">
                              {item.track.artist}
                            </span>
                            <SourceBadge source={item.track.source} compact />
                            {transition ? (
                              <span
                                className={`hidden shrink-0 font-mono text-[10px] sm:inline ${
                                  transition.quality === 'smooth'
                                    ? 'text-cyan/85'
                                    : transition.quality === 'moderate'
                                      ? 'text-muted'
                                      : 'text-accent'
                                }`}
                              >
                                · {transition.label}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {onToggleSaveTrack ? (
                          <button
                            type="button"
                            aria-label={
                              savedPlaylistIds?.has(item.track.id)
                                ? `Remove ${item.track.title} from playlist`
                                : `Save ${item.track.title} to playlist`
                            }
                            onClick={(event) => {
                              event.stopPropagation();
                              onToggleSaveTrack(item.track);
                            }}
                            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] border bg-deck/90 transition-colors sm:h-9 sm:w-9 ${
                              savedPlaylistIds?.has(item.track.id)
                                ? 'border-cyan text-cyan'
                                : 'border-border/80 text-muted hover:border-cyan/60 hover:text-text'
                            }`}
                          >
                            {savedPlaylistIds?.has(item.track.id) ? (
                              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            ) : (
                              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          aria-label={`Play ${item.track.title} now`}
                          onClick={(event) => {
                            event.stopPropagation();
                            onPlayQueueIndex(index);
                          }}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[5px] border border-border/80 bg-deck/90 text-accent transition-colors hover:border-accent hover:bg-accent hover:text-on-accent sm:h-9 sm:w-9"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-expanded={expandedBreakdownId === item.track.id}
                          aria-label={`Inspect match score breakdown for ${item.track.title}`}
                          title="Why this track?"
                          onClick={(event) => {
                            event.stopPropagation();
                            setExpandedBreakdownId((prev) =>
                              prev === item.track.id ? null : item.track.id,
                            );
                          }}
                          className={`hidden min-h-8 cursor-pointer items-center rounded-[5px] border px-2 font-mono text-[10px] font-semibold tabular-nums transition-colors sm:inline-flex ${
                            expandedBreakdownId === item.track.id
                              ? 'border-cyan bg-cyan/15 text-cyan'
                              : 'border-border/80 bg-deck/90 text-accent hover:border-cyan'
                          }`}
                        >
                          {Math.round(item.score * 100)}%
                        </button>
                      </div>
                    </div>

                    {selected ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2">
                        <span className="truncate font-mono text-[10px] text-cyan/90">
                          {item.matchSummary}
                        </span>
                        <div className="flex flex-wrap items-center gap-1">
                          {onSignalTrack ? (
                            <>
                              <button
                                type="button"
                                aria-label={`Like ${item.track.title}`}
                                title="Like track"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onSignalTrack(item.track, 'liked');
                                }}
                                className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border bg-control transition-colors ${
                                  likedTrackIds?.has(item.track.id)
                                    ? 'border-cyan text-cyan'
                                    : 'border-border/80 text-muted hover:text-text'
                                }`}
                              >
                                <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Dislike ${item.track.title}`}
                                title="Dislike track"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onSignalTrack(item.track, 'disliked');
                                }}
                                className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border bg-control transition-colors ${
                                  dislikedTrackIds?.has(item.track.id)
                                    ? 'border-accent text-accent'
                                    : 'border-border/80 text-muted hover:text-text'
                                }`}
                              >
                                <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                              </button>
                            </>
                          ) : null}
                          {onTogglePinTrack ? (
                            <button
                              type="button"
                              aria-label={
                                isPinned
                                  ? `Unpin ${item.track.title}`
                                  : `Pin ${item.track.title} to slot ${index + 1}`
                              }
                              title={isPinned ? 'Unpin slot (F)' : 'Pin slot (F)'}
                              onClick={(event) => {
                                event.stopPropagation();
                                onTogglePinTrack(item.track.id, index);
                              }}
                              className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-[4px] border bg-control px-2 font-mono text-[10px] transition-colors ${
                                isPinned
                                  ? 'border-accent text-accent'
                                  : 'border-border/80 text-muted hover:text-text'
                              }`}
                            >
                              {isPinned ? (
                                <PinOff className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <Pin className="h-3 w-3" aria-hidden="true" />
                              )}
                              <span>{isPinned ? 'Unpin' : 'Pin'}</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            aria-label={`Move ${item.track.title} up`}
                            title="Move up (K)"
                            disabled={index === 0}
                            onClick={(event) => {
                              event.stopPropagation();
                              onMoveItem(index, index - 1);
                            }}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border border-border/80 bg-control text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ArrowUp className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Move ${item.track.title} down`}
                            title="Move down (J)"
                            disabled={index === queue.length - 1}
                            onClick={(event) => {
                              event.stopPropagation();
                              onMoveItem(index, index + 1);
                            }}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border border-border/80 bg-control text-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <ArrowDown className="h-3 w-3" aria-hidden="true" />
                          </button>
                          {onBlockArtist && item.track.artist ? (
                            <button
                              type="button"
                              aria-label={`Block artist ${item.track.artist}`}
                              title={`Block ${item.track.artist}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                onBlockArtist(item.track.artist);
                              }}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border border-border/80 bg-control text-muted transition-colors hover:border-accent hover:text-accent"
                            >
                              <Ban className="h-3 w-3" aria-hidden="true" />
                            </button>
                          ) : null}
                          {onRemoveQueueItem ? (
                            <button
                              type="button"
                              aria-label={`Remove ${item.track.title} from queue`}
                              title="Remove from queue (X)"
                              onClick={(event) => {
                                event.stopPropagation();
                                onRemoveQueueItem(index);
                              }}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[4px] border border-border/80 bg-control text-muted transition-colors hover:border-accent hover:text-accent"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ) : null}

                    {expandedBreakdownId === item.track.id ? (
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2 font-mono text-[10px] text-muted">
                        <span className="rounded-[4px] border border-border/80 bg-control px-2 py-0.5">
                          Mood <span className="text-cyan">{item.scoreBreakdown.mood}%</span>
                        </span>
                        <span className="rounded-[4px] border border-border/80 bg-control px-2 py-0.5">
                          Energy <span className="text-accent">{item.scoreBreakdown.energy}%</span>
                        </span>
                        <span className="rounded-[4px] border border-border/80 bg-control px-2 py-0.5">
                          BPM <span className="text-text">{item.scoreBreakdown.bpm}%</span>
                        </span>
                        <span className="rounded-[4px] border border-border/80 bg-control px-2 py-0.5">
                          Taste{' '}
                          <span
                            className={
                              item.scoreBreakdown.taste >= 0 ? 'text-cyan' : 'text-accent'
                            }
                          >
                            {item.scoreBreakdown.taste >= 0 ? '+' : ''}
                            {item.scoreBreakdown.taste}%
                          </span>
                        </span>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      )}
    </section>
  );
}

export const LiveQueuePanel = memo(LiveQueuePanelComponent);
