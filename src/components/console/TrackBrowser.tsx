'use client';

import { useState } from 'react';
import { Disc3, Play, Plus, Search, Tag } from 'lucide-react';
import { SourceBadge } from '@/components/ui/SourceBadge';
import { searchClientProviders } from '@/lib/providers';
import { CORE_MOOD_TAGS, type Track, type TrackSource } from '@/types/track';

interface TrackBrowserProps {
  poolTracks: Track[];
  onPlayTrack: (track: Track) => void;
  onAddTracksToPool: (tracks: Track[]) => void;
  onUpdateTrackMeta: (
    track: Track,
    moodTags: string[],
    energy: number | null,
    bpm: number | null,
  ) => Promise<void>;
}

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function TrackBrowser({
  poolTracks,
  onPlayTrack,
  onAddTracksToPool,
  onUpdateTrackMeta,
}: TrackBrowserProps) {
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<TrackSource | 'all'>('all');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const result = await searchClientProviders(query, sourceFilter, 10);
      setSearchResults(result.tracks);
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
    <section
      aria-label="Track Catalog and Search"
      className="flex flex-col gap-4 rounded-lg border border-border bg-deck p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <Disc3 className="h-4 w-4 text-accent" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-tight text-text">
            Track Pool &amp; Search
          </h2>
        </div>
        <span className="font-mono text-[11px] text-muted">
          {searchResults.length > 0
            ? `${searchResults.length} RESULTS`
            : `${poolTracks.length} IN POOL`}
        </span>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <label htmlFor="track-search-input" className="sr-only">
            Search Spotify and YouTube tracks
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
            placeholder="Search Spotify + YouTube tracks..."
            className="min-h-10 w-full rounded border border-border bg-control pl-8 pr-3 text-xs text-text placeholder:text-muted"
          />
        </div>

        <div className="flex gap-1.5">
          {(['all', 'spotify', 'youtube'] as const).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`min-h-10 cursor-pointer rounded border px-2.5 font-mono text-[11px] uppercase transition-colors ${
                sourceFilter === src
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-border bg-control text-muted hover:text-text'
              }`}
            >
              {src}
            </button>
          ))}
          <button
            type="submit"
            disabled={searching}
            className="min-h-10 cursor-pointer rounded bg-accent px-3 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {searching ? 'Searching…' : 'Search'}
          </button>
        </div>
      </form>

      <ul className="flex max-h-[34rem] flex-col gap-2 overflow-y-auto pr-1">
        {displayedTracks.map((track) => {
          const isEditing = editingTrackId === track.id;
          const inPool = poolTracks.some((item) => item.id === track.id);

          return (
            <li
              key={track.id}
              className="flex flex-col gap-2 rounded border border-border bg-control/70 p-2.5 transition-colors hover:border-muted/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <SourceBadge source={track.source} compact />
                    <span className="truncate text-sm font-medium text-text">
                      {track.title}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted">
                    <span className="truncate">{track.artist}</span>
                    <span className="font-mono text-[11px] tabular-nums">
                      {formatDuration(track.durationMs)}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums">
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
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-border bg-deck text-accent transition-colors hover:border-accent"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                  </button>
                  {!inPool ? (
                    <button
                      type="button"
                      aria-label={`Add ${track.title} to pool`}
                      onClick={() => onAddTracksToPool([track])}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border border-border bg-deck text-text transition-colors hover:border-accent"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                  <button
                    type="button"
                    aria-label={`Edit tags for ${track.title}`}
                    aria-expanded={isEditing}
                    onClick={() => setEditingTrackId(isEditing ? null : track.id)}
                    className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded border transition-colors ${
                      isEditing
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-border bg-deck text-muted hover:text-text'
                    }`}
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>

              {track.moodTags.length > 0 && !isEditing ? (
                <div className="flex flex-wrap gap-1">
                  {track.moodTags.map((mood) => (
                    <span
                      key={mood}
                      className="rounded border border-border bg-deck px-1.5 py-0.5 text-[10px] text-muted"
                    >
                      {mood}
                    </span>
                  ))}
                </div>
              ) : null}

              {isEditing ? (
                <div className="flex flex-wrap gap-1 border-t border-border pt-2">
                  {CORE_MOOD_TAGS.map((mood) => {
                    const active = track.moodTags.includes(mood);
                    return (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => void toggleTrackMood(track, mood)}
                        className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] transition-colors ${
                          active
                            ? 'border-accent bg-accent text-on-accent'
                            : 'border-border bg-deck text-muted hover:text-text'
                        }`}
                      >
                        {mood}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
