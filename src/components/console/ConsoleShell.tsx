'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LiveQueuePanel } from '@/components/console/LiveQueuePanel';
import { MoodArcDeck } from '@/components/console/MoodArcDeck';
import { TopBar } from '@/components/console/TopBar';
import { TrackBrowser } from '@/components/console/TrackBrowser';
import { TransportBar } from '@/components/console/TransportBar';
import { STARTER_TRACK_POOL, STARTER_VIBE_PRESETS } from '@/lib/demoCatalog';
import { INITIAL_PLAYER_STATE, PlaybackController } from '@/lib/player/playbackController';
import { SpotifyPlaybackAdapter } from '@/lib/player/spotifyAdapter';
import { usePlaybackShortcuts } from '@/lib/player/usePlaybackShortcuts';
import { YouTubePlaybackAdapter } from '@/lib/player/youtubeAdapter';
import { buildDynamicQueue } from '@/lib/queueEngine';
import type { UnifiedPlayerState } from '@/types/player';
import type { QueueConfig, VibePreset } from '@/types/queue';
import type { Track } from '@/types/track';

type MobileDeckTab = 'deck' | 'pool' | 'queue';

interface ConsoleShellProps {
  userEmail: string | null;
  initialSpotifyConnected: boolean;
  initialPresets: VibePreset[];
  initialTracks: Track[];
}

export function ConsoleShell({
  userEmail,
  initialSpotifyConnected,
  initialPresets,
  initialTracks,
}: ConsoleShellProps) {
  const mergedPresets = initialPresets.length > 0 ? initialPresets : STARTER_VIBE_PRESETS;
  const defaultPreset = mergedPresets.find((preset) => preset.isDefault) ?? mergedPresets[0]!;

  const [mobileTab, setMobileTab] = useState<MobileDeckTab>('queue');
  const [presets, setPresets] = useState<VibePreset[]>(mergedPresets);
  const [activePresetId, setActivePresetId] = useState<string | null>(defaultPreset.id);
  const [poolTracks, setPoolTracks] = useState<Track[]>(
    initialTracks.length > 0 ? initialTracks : STARTER_TRACK_POOL,
  );
  const [config, setConfig] = useState<QueueConfig>({
    moodFilters: defaultPreset.moodFilters,
    targetEnergy: defaultPreset.targetEnergy,
    energyTolerance: defaultPreset.energyTolerance,
    bpmRange: { min: defaultPreset.bpmMin, max: defaultPreset.bpmMax },
    arcMode: defaultPreset.arcMode,
    cooldownTracks: defaultPreset.cooldownTracks,
  });
  const [selectedQueueIndex, setSelectedQueueIndex] = useState(0);
  const [playerState, setPlayerState] = useState<UnifiedPlayerState>({
    ...INITIAL_PLAYER_STATE,
    providerStatus: {
      spotify: initialSpotifyConnected ? 'ready' : 'disconnected',
      youtube: 'ready',
    },
  });

  const controllerRef = useRef<PlaybackController | null>(null);
  const youtubeContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const controller = new PlaybackController();
    controller.setProviderStatus(
      'spotify',
      initialSpotifyConnected ? 'ready' : 'disconnected',
    );

    const spotifyAdapter = new SpotifyPlaybackAdapter({
      onProgress: (pos, dur) => controller.updateProgress(pos, dur),
      onTrackEnded: () => void controller.next(),
      onStatusChange: (status, message) =>
        controller.setProviderStatus('spotify', status, message),
    });

    const youtubeAdapter = new YouTubePlaybackAdapter(
      () => youtubeContainerRef.current,
      {
        onProgress: (pos, dur) => controller.updateProgress(pos, dur),
        onTrackEnded: () => void controller.next(),
        onStatusChange: (status, message) =>
          controller.setProviderStatus('youtube', status, message),
      },
    );

    controller.registerAdapter(spotifyAdapter);
    controller.registerAdapter(youtubeAdapter);
    controllerRef.current = controller;

    const unsubscribe = controller.subscribe((nextState) => {
      setPlayerState(nextState);
    });

    return () => {
      unsubscribe();
      controller.destroy();
      controllerRef.current = null;
    };
  }, [initialSpotifyConnected]);

  const rebuildQueue = useCallback(
    (nextConfig: QueueConfig, nextPool: Track[]) => {
      const controller = controllerRef.current;
      const current = controller?.getState().currentTrack ?? null;
      const history = controller?.getState().history ?? [];
      const built = buildDynamicQueue({
        candidates: nextPool,
        config: nextConfig,
        currentTrack: current,
        recentHistory: history,
      });
      controller?.setQueue(built);
      setSelectedQueueIndex((prev) =>
        built.length === 0 ? 0 : Math.min(prev, built.length - 1),
      );
    },
    [],
  );

  useEffect(() => {
    rebuildQueue(config, poolTracks);
  }, [config, poolTracks, rebuildQueue]);

  const handleConfigChange = (nextConfig: QueueConfig) => {
    setActivePresetId(null);
    setConfig(nextConfig);
  };

  const handleSelectPreset = (preset: VibePreset) => {
    setActivePresetId(preset.id);
    setConfig({
      moodFilters: preset.moodFilters,
      targetEnergy: preset.targetEnergy,
      energyTolerance: preset.energyTolerance,
      bpmRange: { min: preset.bpmMin, max: preset.bpmMax },
      arcMode: preset.arcMode,
      cooldownTracks: preset.cooldownTracks,
    });
  };

  const handleSavePreset = async (name: string) => {
    if (userEmail) {
      const res = await fetch('/api/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          moodFilters: config.moodFilters,
          targetEnergy: config.targetEnergy,
          energyTolerance: config.energyTolerance,
          bpmMin: config.bpmRange.min,
          bpmMax: config.bpmRange.max,
          arcMode: config.arcMode,
          cooldownTracks: config.cooldownTracks,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { preset?: VibePreset };
        if (data.preset) {
          setPresets((prev) => [...prev, data.preset!]);
          setActivePresetId(data.preset.id);
          return;
        }
      }
    }

    const localPreset: VibePreset = {
      id: `local-${Date.now()}`,
      name,
      moodFilters: config.moodFilters,
      targetEnergy: config.targetEnergy,
      energyTolerance: config.energyTolerance,
      bpmMin: config.bpmRange.min,
      bpmMax: config.bpmRange.max,
      arcMode: config.arcMode,
      cooldownTracks: config.cooldownTracks,
      isDefault: false,
    };
    setPresets((prev) => [...prev, localPreset]);
    setActivePresetId(localPreset.id);
  };

  const handleAddTracksToPool = (tracks: Track[]) => {
    setPoolTracks((prev) => {
      const existing = new Set(prev.map((item) => item.id));
      const additions = tracks.filter((item) => !existing.has(item.id));
      return additions.length > 0 ? [...additions, ...prev] : prev;
    });
  };

  const handleUpdateTrackMeta = async (
    track: Track,
    moodTags: string[],
    energy: number | null,
    bpm: number | null,
  ) => {
    setPoolTracks((prev) =>
      prev.map((item) =>
        item.id === track.id ? { ...item, moodTags, energy, bpm } : item,
      ),
    );

    if (userEmail) {
      await fetch('/api/tracks/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: track.source,
          sourceId: track.sourceId,
          title: track.title,
          artist: track.artist,
          durationMs: track.durationMs,
          artworkUrl: track.artworkUrl,
          moodTags,
          energyOverride: energy,
          bpmOverride: bpm,
        }),
      }).catch(() => undefined);
    }
  };

  const handleMoveQueueItem = useCallback((fromIndex: number, toIndex: number) => {
    controllerRef.current?.moveQueueItem(fromIndex, toIndex);
    setSelectedQueueIndex(toIndex);
  }, []);

  const handlePlayQueueIndex = useCallback((index: number) => {
    const controller = controllerRef.current;
    if (!controller) {
      return;
    }
    const queue = controller.getState().queue;
    const target = queue[index];
    if (!target) {
      return;
    }
    controller.setQueue(queue.filter((_, itemIndex) => itemIndex !== index));
    void controller.playTrack(target.track, { pushCurrentToHistory: true });
  }, []);

  const handleRerollQueue = useCallback(() => {
    const rotated = poolTracks.length > 1 ? [...poolTracks.slice(1), poolTracks[0]!] : poolTracks;
    rebuildQueue(config, rotated);
  }, [config, poolTracks, rebuildQueue]);

  const shortcutHandlers = useMemo(
    () => ({
      onTogglePlayPause: () => void controllerRef.current?.togglePlayPause(),
      onNextTrack: () => void controllerRef.current?.next(),
      onMoveSelectedDown: () => {
        const len = controllerRef.current?.getState().queue.length ?? 0;
        if (selectedQueueIndex < len - 1) {
          handleMoveQueueItem(selectedQueueIndex, selectedQueueIndex + 1);
        }
      },
      onMoveSelectedUp: () => {
        if (selectedQueueIndex > 0) {
          handleMoveQueueItem(selectedQueueIndex, selectedQueueIndex - 1);
        }
      },
      onRerollQueue: handleRerollQueue,
    }),
    [handleMoveQueueItem, handleRerollQueue, selectedQueueIndex],
  );

  usePlaybackShortcuts(shortcutHandlers);

  const handleDisconnectSpotify = async () => {
    await fetch('/api/spotify/token', { method: 'DELETE' });
    controllerRef.current?.setProviderStatus('spotify', 'disconnected');
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-text">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5">
        <TopBar
          userEmail={userEmail}
          providerStatus={playerState.providerStatus}
          onDisconnectSpotify={handleDisconnectSpotify}
        />

        <nav
          aria-label="Console Deck Sections"
          className="sticky top-0 z-20 grid grid-cols-3 gap-1.5 rounded-lg border border-border bg-deck/95 p-1.5 backdrop-blur lg:hidden"
        >
          {(
            [
              { id: 'deck', label: 'Mood Deck' },
              { id: 'pool', label: `Pool (${poolTracks.length})` },
              { id: 'queue', label: `Queue (${playerState.queue.length})` },
            ] as const
          ).map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => setMobileTab(tab.id)}
                className={`min-h-11 cursor-pointer rounded px-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-accent text-on-accent'
                    : 'bg-control text-muted hover:text-text'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <main className="grid flex-1 gap-5 lg:grid-cols-12">
          <div className={`${mobileTab === 'deck' ? 'block' : 'hidden'} lg:col-span-4 lg:block`}>
            <MoodArcDeck
              config={config}
              presets={presets}
              activePresetId={activePresetId}
              isAuthenticated={Boolean(userEmail)}
              onConfigChange={handleConfigChange}
              onSelectPreset={handleSelectPreset}
              onSavePreset={handleSavePreset}
            />
          </div>

          <div className={`${mobileTab === 'pool' ? 'block' : 'hidden'} lg:col-span-4 lg:block`}>
            <TrackBrowser
              poolTracks={poolTracks}
              isAuthenticated={Boolean(userEmail)}
              onPlayTrack={(track) => void controllerRef.current?.playTrack(track)}
              onAddTracksToPool={handleAddTracksToPool}
              onUpdateTrackMeta={handleUpdateTrackMeta}
            />
          </div>

          <div className={`${mobileTab === 'queue' ? 'block' : 'hidden'} lg:col-span-4 lg:block`}>
            <LiveQueuePanel
              queue={playerState.queue}
              selectedIndex={selectedQueueIndex}
              onSelectIndex={setSelectedQueueIndex}
              onPlayQueueIndex={handlePlayQueueIndex}
              onMoveItem={handleMoveQueueItem}
              onRerollQueue={handleRerollQueue}
            />
          </div>
        </main>
      </div>

      <TransportBar
        state={playerState}
        youtubeContainerRef={youtubeContainerRef}
        onTogglePlayPause={() => void controllerRef.current?.togglePlayPause()}
        onNext={() => void controllerRef.current?.next()}
        onPrevious={() => void controllerRef.current?.previous()}
        onSeek={(positionMs) => void controllerRef.current?.seek(positionMs)}
        onVolumeChange={(volume) => void controllerRef.current?.setVolume(volume)}
      />
    </div>
  );
}
