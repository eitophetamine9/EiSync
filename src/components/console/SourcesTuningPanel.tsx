'use client';

import { useState } from 'react';
import { MoodArcDeck } from '@/components/console/MoodArcDeck';
import { TrackBrowser } from '@/components/console/TrackBrowser';
import type { QueueConfig, VibePreset } from '@/types/queue';
import type { Track } from '@/types/track';

type PanelTab = 'sources' | 'tuning';

interface SourcesTuningPanelProps {
  poolTracks: Track[];
  config: QueueConfig;
  presets: VibePreset[];
  activePresetId: string | null;
  isAuthenticated: boolean;
  highlighted?: boolean;
  onPlayTrack: (track: Track) => void;
  onAddTracksToPool: (tracks: Track[]) => void;
  onUpdateTrackMeta: (
    track: Track,
    moodTags: string[],
    energy: number | null,
    bpm: number | null,
  ) => Promise<void>;
  onConfigChange: (next: QueueConfig) => void;
  onSelectPreset: (preset: VibePreset) => void;
  onSavePreset: (name: string) => Promise<void>;
}

export function SourcesTuningPanel({
  poolTracks,
  config,
  presets,
  activePresetId,
  isAuthenticated,
  highlighted = false,
  onPlayTrack,
  onAddTracksToPool,
  onUpdateTrackMeta,
  onConfigChange,
  onSelectPreset,
  onSavePreset,
}: SourcesTuningPanelProps) {
  const [activeTab, setActiveTab] = useState<PanelTab>('sources');

  return (
    <section
      data-tour="sources-tuning"
      aria-label="Sources and Tuning"
      className={`flex w-full min-w-0 flex-col gap-4 rounded-[2px] border bg-deck p-3.5 sm:p-4 transition-colors ${
        highlighted ? 'border-accent' : 'border-border'
      }`}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex gap-1" role="tablist" aria-label="Sources and Tuning tabs">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'sources'}
            onClick={() => setActiveTab('sources')}
            className={`min-h-9 cursor-pointer rounded-[2px] border px-3 font-mono text-xs uppercase transition-colors ${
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
            className={`min-h-9 cursor-pointer rounded-[2px] border px-3 font-mono text-xs uppercase transition-colors ${
              activeTab === 'tuning'
                ? 'border-accent bg-accent text-on-accent font-semibold'
                : 'border-border bg-control text-muted hover:text-text'
            }`}
          >
            Tuning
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
      ) : (
        <MoodArcDeck
          config={config}
          presets={presets}
          activePresetId={activePresetId}
          isAuthenticated={isAuthenticated}
          onConfigChange={onConfigChange}
          onSelectPreset={onSelectPreset}
          onSavePreset={onSavePreset}
        />
      )}
    </section>
  );
}
