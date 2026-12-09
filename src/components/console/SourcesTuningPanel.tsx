'use client';

import { useState } from 'react';
import { LyricsTelemetryPanel } from '@/components/console/LyricsTelemetryPanel';
import { MoodArcDeck } from '@/components/console/MoodArcDeck';
import { SavedPlaylistPanel } from '@/components/console/SavedPlaylistPanel';
import { SessionInsightsPanel } from '@/components/console/SessionInsightsPanel';
import type { DeckSideTab } from '@/components/console/SessionStatusStrip';
import { TrackBrowser } from '@/components/console/TrackBrowser';
import type { DjToneProfile } from '@/lib/djToneProfiles';
import type { EiSyncBackupPayload } from '@/lib/sessionBackup';
import type { StudioThemePrefs } from '@/lib/studioTheme';
import type { BehaviorSignal, QueueConfig, VibePreset } from '@/types/queue';
import type { Track, TrackCuePoint } from '@/types/track';

interface SourcesTuningPanelProps {
  poolTracks: Track[];
  savedPlaylist: Track[];
  savedPlaylistsMap?: Record<string, Track[]>;
  playlistNames?: string[];
  activePlaylistName?: string;
  currentTrack: Track | null;
  progressMs?: number;
  activeTrackCues?: TrackCuePoint[];
  onAddCue?: (positionMs: number, label: string) => void;
  onJumpCue?: (positionMs: number) => void;
  onDeleteCue?: (cueId: string) => void;
  history?: Track[];
  journalTimestampsMs?: number[];
  behaviorSignals?: BehaviorSignal[];
  config: QueueConfig;
  crossfadeSeconds: number;
  presets: VibePreset[];
  activePresetId: string | null;
  isAuthenticated: boolean;
  highlighted?: boolean;
  activeTab?: DeckSideTab;
  onTabChange?: (tab: DeckSideTab) => void;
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
  onConfigChange: (next: QueueConfig) => void;
  onCrossfadeChange: (seconds: number) => void;
  onApplyToneProfile: (profile: DjToneProfile) => void;
  onSelectPreset: (preset: VibePreset) => void;
  onSavePreset: (name: string) => Promise<void>;
  onToggleSaveTrack: (track: Track) => void;
  onLoadSavedPlaylist: () => void;
  onSelectPlaylist?: (name: string) => void;
  onCreatePlaylist?: (name: string) => void;
  onRenamePlaylist?: (fromName: string, toName: string) => void;
  onDeletePlaylist?: (name: string) => void;
  onDuplicatePlaylist?: (name: string) => void;
  onShareMixtape?: (title: string, tracks: Track[]) => Promise<string | null>;
  blockedArtists?: string[];
  onUnblockArtist?: (artist: string) => void;
  themePrefs?: StudioThemePrefs;
  onThemePrefsChange?: (next: StudioThemePrefs) => void;
  onRestoreBackup?: (payload: EiSyncBackupPayload) => void;
}

export function SourcesTuningPanel({
  poolTracks,
  savedPlaylist,
  savedPlaylistsMap = {},
  playlistNames,
  activePlaylistName,
  currentTrack,
  progressMs = 0,
  activeTrackCues = [],
  onAddCue,
  onJumpCue,
  onDeleteCue,
  history = [],
  journalTimestampsMs = [],
  behaviorSignals = [],
  config,
  crossfadeSeconds,
  presets,
  activePresetId,
  isAuthenticated,
  highlighted = false,
  activeTab: controlledTab,
  onTabChange,
  onPlayTrack,
  onPlayNext,
  onAddToQueue,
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
  onRenamePlaylist,
  onDeletePlaylist,
  onDuplicatePlaylist,
  onShareMixtape,
  blockedArtists,
  onUnblockArtist,
  themePrefs,
  onThemePrefsChange,
  onRestoreBackup,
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
        <div
          className="console-scroll flex min-w-0 flex-1 flex-nowrap gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0"
          role="tablist"
          aria-label="Sources and Tuning tabs"
        >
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
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'insights'}
            onClick={() => setActiveTab('insights')}
            className={`min-h-8 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors ${
              activeTab === 'insights'
                ? 'border-cyan bg-cyan text-canvas font-semibold'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            Insights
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
          onPlayNext={onPlayNext}
          onAddToQueue={onAddToQueue}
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
          onRenamePlaylist={onRenamePlaylist}
          onDeletePlaylist={onDeletePlaylist}
          onDuplicatePlaylist={onDuplicatePlaylist}
          onShareMixtape={onShareMixtape}
          onPlayTrack={onPlayTrack}
          onRemoveTrack={onToggleSaveTrack}
          onLoadAllToDeck={onLoadSavedPlaylist}
        />
      ) : activeTab === 'lyrics' ? (
        <LyricsTelemetryPanel
          currentTrack={currentTrack}
          progressMs={progressMs}
          cuePoints={activeTrackCues}
          onAddCue={onAddCue}
          onJumpCue={onJumpCue}
          onDeleteCue={onDeleteCue}
        />
      ) : (
        <SessionInsightsPanel
          history={history}
          journalTimestampsMs={journalTimestampsMs}
          currentTrack={currentTrack}
          behaviorSignals={behaviorSignals}
          playlists={savedPlaylistsMap}
          presets={presets}
          blockedArtists={blockedArtists ?? []}
          themePrefs={themePrefs}
          onThemePrefsChange={onThemePrefsChange}
          onRestoreBackup={(payload) => onRestoreBackup?.(payload)}
        />
      )}
    </section>
  );
}
