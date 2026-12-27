'use client';

import { memo, useRef, useState } from 'react';
import { FileText, Link2, ListEnd, ListStart, Play, Plus, Search, Tag } from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import { searchClientProviders } from '@/lib/providers';
import { CORE_MOOD_TAGS, type CoreMoodTag, type Track, type TrackSource } from '@/types/track';

interface TrackBrowserProps {
  poolTracks: Track[];
  isAuthenticated: boolean;
  onPlayTrack: (track: Track) => void;
  onPlayNext?: (track: Track) => void;
  onAddToQueue?: (track: Track) => void;
  onAddTracksToPool: (tracks: Track[]) => void;
  onUpdateTrackMeta: (
    track: Track,
    moodTags: string[],
    energy: number | null,
    bpm: number | null,
  ) => Promise<void>;
}

interface AutotagBatchResponse {
  tracks?: Array<{
    id: string;
    moodTags: CoreMoodTag[];
    energy: number;
    bpm: number;
  }>;
  provider?: 'gemini' | 'heuristic';
}

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

function TrackBrowserComponent({
  poolTracks,
  isAuthenticated,
  onPlayTrack,
  onPlayNext,
  onAddToQueue,
  onAddTracksToPool,
  onUpdateTrackMeta,
}: TrackBrowserProps) {
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [pasteModeOpen, setPasteModeOpen] = useState(false);
  const [pastedTracklist, setPastedTracklist] = useState('');
  const importLockRef = useRef(false);

  const handleImportTracklistText = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = pastedTracklist.trim();
    if (!trimmed || importing || importLockRef.current) {
      return;
    }
    importLockRef.current = true;
    setImporting(true);
    setImportStatus(null);
    try {
      const res = await fetch('/api/playlist/import-text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
      });
      const data = (await res.json()) as { tracks?: Track[]; error?: string };
      if (!res.ok) {
        setImportStatus(data.error ?? 'Could not parse tracklist');
        return;
      }
      const tracks = Array.isArray(data.tracks) ? data.tracks : [];
      if (tracks.length === 0) {
        setImportStatus('No matching studio tracks found for pasted lines.');
        return;
      }
      onAddTracksToPool(tracks);
      setPastedTracklist('');
      setPasteModeOpen(false);
      setImportStatus(`Resolved ${tracks.length} tracks from pasted list.`);
    } catch {
      setImportStatus('Network error while resolving pasted tracklist.');
    } finally {
      importLockRef.current = false;
      setImporting(false);
    }
  };

  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<TrackSource | 'all'>('all');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);

  const autotagTracks = async (tracks: Track[]): Promise<Track[]> => {
    const needsProfiling = tracks.filter(
      (item) => item.moodTags.length === 0 || item.energy === null || item.bpm === null,
    );
    if (needsProfiling.length === 0) {
      return tracks;
    }

    try {
      const res = await fetch('/api/ai/autotag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tracks: needsProfiling.map((item) => ({
            id: item.id,
            title: item.title,
            artist: item.artist,
            source: item.source,
            sourceId: item.sourceId,
          })),
        }),
      });
      if (!res.ok) {
        return tracks;
      }
      const data = (await res.json()) as AutotagBatchResponse;
      const taggedMap = new Map((data.tracks ?? []).map((item) => [item.id, item]));
      return tracks.map((track) => {
        const inferred = taggedMap.get(track.id);
        if (!inferred) {
          return track;
        }
        return {
          ...track,
          moodTags: track.moodTags.length > 0 ? track.moodTags : inferred.moodTags,
          energy: track.energy ?? inferred.energy,
          bpm: track.bpm ?? inferred.bpm,
        };
      });
    } catch {
      return tracks;
    }
  };

  const handleImportPlaylist = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = playlistUrl.trim();
    if (!trimmed || importing || importLockRef.current) {
      return;
    }
    importLockRef.current = true;
    setImporting(true);
    setImportStatus(null);
    try {
      const res = await fetch('/api/import/playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: trimmed }),
      });
      const data = (await res.json()) as { tracks?: Track[]; error?: string };
      if (!res.ok) {
        setImportStatus(data.error ?? 'Import failed');
        return;
      }
      const imported = data.tracks ?? [];
      if (imported.length > 0) {
        setImportStatus(`Imported ${imported.length} tracks — profiling mood & BPM…`);
        const profiled = await autotagTracks(imported);
        onAddTracksToPool(profiled);
        setImportStatus(`Imported & profiled ${profiled.length} tracks.`);
        setPlaylistUrl('');
      } else {
        setImportStatus('No playable tracks found in that playlist.');
      }
    } catch {
      setImportStatus('Network error while importing playlist.');
    } finally {
      importLockRef.current = false;
      setImporting(false);
    }
  };

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const result = await searchClientProviders(query, sourceFilter, 10);
      const profiled = await autotagTracks(result.tracks);
      setSearchResults(profiled);
    } finally {
      setSearching(false);
    }
  };

  const displayedTracks = searchResults.length > 0 ? searchResults : poolTracks;

  const toggleTrackMood = async (track: Track, mood: string) => {
    const exists = track.moodTags.includes(mood);
    const nextMoods = exists
      ? track.moodTags.filter((item) => item !== mood)
      : [...track.moodTags, mood];
    await onUpdateTrackMeta(track, nextMoods, track.energy, track.bpm);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[11px] text-muted uppercase">
          Playlist Importer &amp; Search
        </span>
        <span className="font-mono text-[11px] tabular-nums text-cyan">
          {searchResults.length > 0
            ? `${searchResults.length} RESULTS`
            : `${poolTracks.length} TRACKS`}
        </span>
      </div>

      <form
        onSubmit={handleImportPlaylist}
        className="flex flex-col gap-2.5 rounded-[6px] border border-border/80 bg-control/75 p-3"
      >
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="playlist-import-url"
            className="flex items-center gap-1.5 text-xs font-medium text-text"
          >
            <Link2 className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Import Playlist URL
          </label>
          <button
            type="button"
            onClick={() => setPasteModeOpen((prev) => !prev)}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-cyan uppercase hover:underline"
          >
            <FileText className="h-3 w-3" aria-hidden="true" />
            {pasteModeOpen ? 'Hide Text Import' : 'Paste Tracklist'}
          </button>
        </div>

        {pasteModeOpen ? (
          <div className="mt-1 flex flex-col gap-2 border-t border-border pt-2">
            <textarea
              rows={3}
              value={pastedTracklist}
              onChange={(event) => {
                setPastedTracklist(event.target.value);
                if (importStatus) {
                  setImportStatus(null);
                }
              }}
              placeholder={'Paste lines like:\nFrank Ocean - Ivy\nSZA - Kill Bill'}
              className="w-full rounded-[2px] border border-border bg-deck p-2 font-mono text-xs text-text placeholder:text-muted"
            />
            <button
              type="button"
              disabled={importing || !pastedTracklist.trim()}
              onClick={(event) => void handleImportTracklistText(event)}
              className="min-h-9 cursor-pointer self-end rounded-[2px] border border-cyan bg-cyan/15 px-3 font-mono text-[11px] font-semibold text-cyan transition-colors hover:bg-cyan hover:text-canvas disabled:opacity-45"
            >
              {importing ? 'Resolving…' : 'Resolve Lines'}
            </button>
          </div>
        ) : null}

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="playlist-import-url"
            type="url"
            value={playlistUrl}
            onChange={(event) => {
              setPlaylistUrl(event.target.value);
              if (importStatus) {
                setImportStatus(null);
              }
            }}
            placeholder="Paste YouTube or public Spotify playlist URL"
            className="min-h-10 min-w-0 flex-1 rounded-[2px] border border-border bg-deck px-2.5 text-xs text-text placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={!playlistUrl.trim() || importing}
            className="min-h-10 cursor-pointer rounded-[2px] border border-border bg-deck px-3 text-xs font-medium text-text transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            {importing ? 'Importing…' : 'Import'}
          </button>
        </div>

        {!isAuthenticated ? (
          <p className="text-[11px] text-muted">
            Sign in to save imported playlists and auto-profiled tags to your library.
          </p>
        ) : null}

        {importStatus ? (
          <p role="status" className="text-[11px] text-accent">
            {importStatus}
          </p>
        ) : null}
      </form>

      <form onSubmit={handleSearch} className="flex flex-col gap-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <label htmlFor="track-search-input" className="sr-only">
            Search YouTube and Spotify tracks
          </label>
          <input
            id="track-search-input"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (!event.target.value.trim()) {
                setSearchResults([]);
              }
            }}
            placeholder="Search tracks across YouTube + Spotify..."
            className="min-h-10 w-full rounded-[2px] border border-border bg-control pl-8 pr-3 text-xs text-text placeholder:text-muted"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 rounded-[6px] border border-border/70 bg-control/90 p-0.5">
            {(['all', 'youtube', 'spotify'] as const).map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`min-h-8 cursor-pointer rounded-[4px] px-2.5 font-mono text-[11px] uppercase transition-colors ${
                  sourceFilter === src
                    ? 'bg-accent/20 text-accent font-semibold'
                    : 'text-muted hover:text-text'
                }`}
              >
                {src}
              </button>
            ))}
          </div>
          <button
            type="submit"
            disabled={searching}
            className="ml-auto min-h-9 cursor-pointer rounded-[6px] bg-accent px-4 text-xs font-semibold text-on-accent uppercase transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {searching ? 'Searching…' : 'Search'}
          </button>
        </div>
      </form>

      <ul
        data-lenis-prevent
        className="console-scroll flex flex-col divide-y divide-border/70 overflow-hidden rounded-[6px] border border-border/80 bg-control/55 lg:max-h-[26rem] lg:overflow-y-auto"
      >
        {displayedTracks.map((track) => {
          const isEditing = editingTrackId === track.id;
          const inPool = poolTracks.some((item) => item.id === track.id);

          return (
            <li
              key={track.id}
              className="flex flex-col gap-2 px-3 py-3 transition-colors hover:bg-deck/75"
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <SourceBadge source={track.source} compact />
                    <span className="truncate text-sm font-semibold text-text">
                      {track.title}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-muted">
                    <span className="truncate font-medium">{track.artist}</span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {formatDuration(track.durationMs)}
                    </span>
                    <span className="font-mono text-[11px] text-cyan/85 tabular-nums">
                      {track.energy !== null ? `E:${track.energy.toFixed(2)}` : 'E:--'}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {track.bpm !== null ? `${Math.round(track.bpm)} BPM` : '-- BPM'}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Play ${track.title}`}
                    onClick={() => onPlayTrack(track)}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[5px] border border-border/80 bg-deck text-accent transition-colors hover:border-accent hover:bg-accent hover:text-on-accent"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {onPlayNext ? (
                    <button
                      type="button"
                      aria-label={`Play ${track.title} next`}
                      title="Play next"
                      onClick={() => onPlayNext(track)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[5px] border border-border/80 bg-deck text-cyan transition-colors hover:border-cyan"
                    >
                      <ListStart className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                  {onAddToQueue ? (
                    <button
                      type="button"
                      aria-label={`Append ${track.title} to queue`}
                      title="Add to queue"
                      onClick={() => onAddToQueue(track)}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[5px] border border-border/80 bg-deck text-muted transition-colors hover:border-cyan hover:text-text"
                    >
                      <ListEnd className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                  {!inPool ? (
                    <button
                      type="button"
                      aria-label={`Add ${track.title} to crate`}
                      onClick={() => onAddTracksToPool([track])}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[5px] border border-border/80 bg-deck text-text transition-colors hover:border-accent"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Edit tags for ${track.title}`}
                    aria-expanded={isEditing}
                    onClick={() => setEditingTrackId(isEditing ? null : track.id)}
                    className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[5px] border transition-colors ${
                      isEditing
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-border/80 bg-deck text-muted hover:text-text'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {track.moodTags.length > 0 && !isEditing ? (
                <p className="font-mono text-[10px] text-muted uppercase">
                  {track.moodTags.join(' / ')}
                </p>
              ) : null}

              {isEditing ? (
                <div className="flex flex-col gap-2.5 border-t border-border pt-2.5">
                  <div className="flex flex-wrap gap-1">
                    {CORE_MOOD_TAGS.map((mood) => {
                      const active = track.moodTags.includes(mood);
                      return (
                        <button
                          key={mood}
                          type="button"
                          onClick={() => void toggleTrackMood(track, mood)}
                          className={`min-h-8 cursor-pointer rounded-[2px] border px-2 py-0.5 text-[11px] transition-colors ${
                            active
                              ? 'border-accent bg-accent text-on-accent font-semibold'
                              : 'border-border bg-deck text-muted hover:text-text'
                          }`}
                        >
                          {mood}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex flex-col gap-1 text-[11px] text-muted">
                      Energy (0–1)
                      <input
                        type="number"
                        min={0}
                        max={1}
                        step={0.05}
                        value={track.energy ?? ''}
                        placeholder="0.50"
                        onChange={(event) => {
                          const val = event.target.value === '' ? null : Number(event.target.value);
                          void onUpdateTrackMeta(track, track.moodTags, val, track.bpm);
                        }}
                        className="min-h-9 rounded-[2px] border border-border bg-deck px-2 font-mono text-xs text-text"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] text-muted">
                      BPM
                      <input
                        type="number"
                        min={40}
                        max={240}
                        step={1}
                        value={track.bpm ?? ''}
                        placeholder="120"
                        onChange={(event) => {
                          const val = event.target.value === '' ? null : Number(event.target.value);
                          void onUpdateTrackMeta(track, track.moodTags, track.energy, val);
                        }}
                        className="min-h-9 rounded-[2px] border border-border bg-deck px-2 font-mono text-xs text-text"
                      />
                    </label>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export const TrackBrowser = memo(TrackBrowserComponent);
