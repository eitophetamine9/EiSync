'use client';

import { useState } from 'react';
import { LyricsTelemetryPanel } from '@/components/console/LyricsTelemetryPanel';
import { MoodArcDeck } from '@/components/console/MoodArcDeck';
import { SavedPlaylistPanel } from '@/components/console/SavedPlaylistPanel';
import type { DeckSideTab } from '@/components/console/SessionStatusStrip';
import { TrackBrowser } from '@/components/console/TrackBrowser';
import type { DjToneProfile } from '@/lib/djToneProfiles';
import type { QueueConfig, VibePreset } from '@/types/queue';
import type { Track } from '@/types/track';

interface SourcesTuningPanelProps {
  poolTracks: Track[];
  savedPlaylist: Track[];
  playlistNames?: string[];
  activePlaylistName?: string;
  currentTrack: Track | null;
  config: QueueConfig;
  crossfadeSeconds: number;
  presets: VibePreset[];
  activePresetId: string | null;
  isAuthenticated: boolean;
  highlighted?: boolean;
  activeTab?: DeckSideTab;
  onTabChange?: (tab: DeckSideTab) => void;
  onPlayTrack: (track: Track) => void;
  onAddTracksToPool: (tracks: Track[]) => void;
  onUpdateTrackMeta: (
    track: Track,
    moodTags: string[],
    energy: number | null,
    bpm: number | null,
  ) => Promise<void>;
  onConfigChange: (next: QueueConfig) => void;
  onCrossfadeChange: (seconds: number) => void;
  onApplyToneProfile: (profile: DjToneProfile) => void;
  onSelectPreset: (preset: VibePreset) => void;
  onSavePreset: (name: string) => Promise<void>;
  onToggleSaveTrack: (track: Track) => void;
  onLoadSavedPlaylist: () => void;
  onSelectPlaylist?: (name: string) => void;
  onCreatePlaylist?: (name: string) => void;
  blockedArtists?: string[];
  onUnblockArtist?: (artist: string) => void;
}

export function SourcesTuningPanel({
  poolTracks,
  savedPlaylist,
  playlistNames,
  activePlaylistName,
  currentTrack,
  config,
  crossfadeSeconds,
  presets,
  activePresetId,
  isAuthenticated,
  highlighted = false,
  activeTab: controlledTab,
  onTabChange,
  onPlayTrack,
  onAddTracksToPool,
  onUpdateTrackMeta,
  onConfigChange,
  onCrossfadeChange,
  onApplyToneProfile,
  onSelectPreset,
  onSavePreset,
  onToggleSaveTrack,
  onLoadSavedPlaylist,
  onSelectPlaylist,
  onCreatePlaylist,
  blockedArtists,
  onUnblockArtist,
}: SourcesTuningPanelProps) {
  const [internalTab, setInternalTab] = useState<DeckSideTab>('sources');
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (next: DeckSideTab) => {
    setInternalTab(next);
    onTabChange?.(next);
  };

  return (
    <section
      data-tour="sources-tuning"
      aria-label="Sources and Tuning"
      className={`flex w-full min-w-0 flex-col gap-4 rounded-[2px] border bg-deck/75 p-3.5 backdrop-blur-md sm:p-4 transition-colors ${
        highlighted ? 'border-accent' : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Sources and Tuning tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sources'}
            onClick={() => setActiveTab('sources')}
            className={`min-h-8 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors ${
              activeTab === 'sources'
                ? 'border-accent bg-accent text-on-accent font-semibold'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            Sources ({poolTracks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tuning'}
            onClick={() => setActiveTab('tuning')}
            className={`min-h-8 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors ${
              activeTab === 'tuning'
                ? 'border-accent bg-accent text-on-accent font-semibold'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            Tuning
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'playlist'}
            onClick={() => setActiveTab('playlist')}
            className={`min-h-8 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors ${
              activeTab === 'playlist'
                ? 'border-cyan bg-cyan text-canvas font-semibold'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            Playlist ({savedPlaylist.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lyrics'}
            onClick={() => setActiveTab('lyrics')}
            className={`min-h-8 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors ${
              activeTab === 'lyrics'
                ? 'border-accent bg-accent text-on-accent font-semibold'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            Lyrics
          </button>
        </div>

        <span className="font-mono text-[10px] text-cyan uppercase">
          {config.arcMode.replace('_', ' ')}
        </span>
      </div>

      {activeTab === 'sources' ? (
        <TrackBrowser
          poolTracks={poolTracks}
          isAuthenticated={isAuthenticated}
          onPlayTrack={onPlayTrack}
          onAddTracksToPool={onAddTracksToPool}
          onUpdateTrackMeta={onUpdateTrackMeta}
        />
      ) : activeTab === 'tuning' ? (
        <MoodArcDeck
          config={config}
          crossfadeSeconds={crossfadeSeconds}
          presets={presets}
          activePresetId={activePresetId}
          isAuthenticated={isAuthenticated}
          onConfigChange={onConfigChange}
          onCrossfadeChange={onCrossfadeChange}
          onApplyToneProfile={onApplyToneProfile}
          onSelectPreset={onSelectPreset}
          onSavePreset={onSavePreset}
          blockedArtists={blockedArtists}
          onUnblockArtist={onUnblockArtist}
        />
      ) : activeTab === 'playlist' ? (
        <SavedPlaylistPanel
          tracks={savedPlaylist}
          playlistNames={playlistNames}
          activePlaylistName={activePlaylistName}
          onSelectPlaylist={onSelectPlaylist}
          onCreatePlaylist={onCreatePlaylist}
          onPlayTrack={onPlayTrack}
          onRemoveTrack={onToggleSaveTrack}
          onLoadAllToDeck={onLoadSavedPlaylist}
        />
      ) : (
        <LyricsTelemetryPanel currentTrack={currentTrack} />
      )}
    </section>
  );
}
