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
  onOpenMyMixtapes?: () => void;
  onCleanDuplicates?: () => void;
  onResolveBrokenLinks?: (trackIds: string[]) => Promise<void>;
  unembeddableIds?: ReadonlySet<string>;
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
  onOpenMyMixtapes,
  onCleanDuplicates,
  onResolveBrokenLinks,
  unembeddableIds,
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
      className={`flex w-full min-w-0 flex-col gap-4 rounded-[8px] border bg-deck/80 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_20px_50px_rgba(0,0,0,0.35)] backdrop-blur-md sm:p-5 transition-colors ${
        highlighted ? 'border-accent' : 'border-border/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/80 pb-3.5">
        <div
          className="console-scroll flex min-w-0 flex-1 flex-nowrap gap-1 overflow-x-auto rounded-[6px] border border-border/70 bg-control/90 p-1 sm:flex-wrap sm:overflow-visible"
          role="tablist"
          aria-label="Sources and Tuning tabs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sources'}
            onClick={() => setActiveTab('sources')}
            className={`min-h-8 shrink-0 cursor-pointer rounded-[4px] px-2.5 font-mono text-[11px] uppercase transition-all ${
              activeTab === 'sources'
                ? 'bg-accent text-on-accent font-semibold shadow-[0_0_12px_rgba(255,107,26,0.28)]'
                : 'text-muted hover:bg-deck/70 hover:text-text'
            }`}
          >
            Sources ({poolTracks.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'tuning'}
            onClick={() => setActiveTab('tuning')}
            className={`min-h-8 shrink-0 cursor-pointer rounded-[4px] px-2.5 font-mono text-[11px] uppercase transition-all ${
              activeTab === 'tuning'
                ? 'bg-accent text-on-accent font-semibold shadow-[0_0_12px_rgba(255,107,26,0.28)]'
                : 'text-muted hover:bg-deck/70 hover:text-text'
            }`}
          >
            Tuning
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'playlist'}
            onClick={() => setActiveTab('playlist')}
            className={`min-h-8 shrink-0 cursor-pointer rounded-[4px] px-2.5 font-mono text-[11px] uppercase transition-all ${
              activeTab === 'playlist'
                ? 'bg-cyan text-canvas font-semibold shadow-[0_0_12px_rgba(77,201,230,0.28)]'
                : 'text-muted hover:bg-deck/70 hover:text-text'
            }`}
          >
            Playlist ({savedPlaylist.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'lyrics'}
            onClick={() => setActiveTab('lyrics')}
            className={`min-h-8 shrink-0 cursor-pointer rounded-[4px] px-2.5 font-mono text-[11px] uppercase transition-all ${
              activeTab === 'lyrics'
                ? 'bg-accent text-on-accent font-semibold shadow-[0_0_12px_rgba(255,107,26,0.28)]'
                : 'text-muted hover:bg-deck/70 hover:text-text'
            }`}
          >
            Lyrics
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'insights'}
            onClick={() => setActiveTab('insights')}
            className={`min-h-8 shrink-0 cursor-pointer rounded-[4px] px-2.5 font-mono text-[11px] uppercase transition-all ${
              activeTab === 'insights'
                ? 'bg-cyan text-canvas font-semibold shadow-[0_0_12px_rgba(77,201,230,0.28)]'
                : 'text-muted hover:bg-deck/70 hover:text-text'
            }`}
          >
            Insights
          </button>
        </div>

        <span className="shrink-0 rounded-full border border-cyan/35 bg-cyan/10 px-2.5 py-1 font-mono text-[10px] text-cyan uppercase">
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
          onOpenMyMixtapes={onOpenMyMixtapes}
          onCleanDuplicates={onCleanDuplicates}
          onResolveBrokenLinks={onResolveBrokenLinks}
          unembeddableIds={unembeddableIds}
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
