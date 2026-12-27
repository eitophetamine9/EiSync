import { useEffect, useRef, useState } from 'react';
import { loadPlaybackPrefs } from '@/hooks/deck/useDeckPersistence';
import { getCrossfadeSeconds } from '@/lib/player/playbackErrors';
import { INITIAL_PLAYER_STATE, PlaybackController } from '@/lib/player/playbackController';
import { SpotifyPlaybackAdapter } from '@/lib/player/spotifyAdapter';
import { YouTubePlaybackAdapter } from '@/lib/player/youtubeAdapter';
import type { UnifiedPlayerState } from '@/types/player';

export interface PlaybackBridgeParams {
  initialSpotifyConnected: boolean;
  youtubeContainerRef: React.RefObject<HTMLDivElement | null>;
}

export interface PlaybackBridgeResult {
  controllerRef: React.RefObject<PlaybackController | null>;
  playerState: UnifiedPlayerState;
  unembeddableIds: ReadonlySet<string>;
}

export function usePlaybackBridge({
  initialSpotifyConnected,
  youtubeContainerRef,
}: PlaybackBridgeParams): PlaybackBridgeResult {
  const controllerRef = useRef<PlaybackController | null>(null);
  const [unembeddableIds, setUnembeddableIds] = useState<ReadonlySet<string>>(() => new Set());
  const [playerState, setPlayerState] = useState<UnifiedPlayerState>({
    ...INITIAL_PLAYER_STATE,
    providerStatus: {
      spotify: initialSpotifyConnected ? 'ready' : 'disconnected',
      youtube: 'ready',
    },
  });

  useEffect(() => {
    const controller = new PlaybackController();
    controllerRef.current = controller;

    const prefs = loadPlaybackPrefs();
    void controller.setVolume(prefs.volume);
    void controller.setPlaybackRate(prefs.playbackRate);
    controller.setRepeatMode(prefs.repeatMode);
    controller.setCrossfadeSeconds(getCrossfadeSeconds(prefs.crossfadeProfile));

    const unsubscribe = controller.subscribe((nextState) => {
      setPlayerState(nextState);
    });
    const unsubscribeUnembeddable = controller.subscribeUnembeddable((ids) => {
      setUnembeddableIds(ids);
    });

    const youtubeAdapter = new YouTubePlaybackAdapter(
      () => youtubeContainerRef.current,
      {
        onStateChange: (snapshot) => controller.handleAdapterUpdate('youtube', snapshot),
        onTrackEnd: () => {
          void controller.handleTrackEnded('youtube');
        },
        onError: (message) => {
          void controller.handleAdapterError('youtube', message);
        },
      },
    );

    const spotifyAdapter = new SpotifyPlaybackAdapter(
      async () => {
        const res = await fetch('/api/spotify/token');
        if (!res.ok) {
          return null;
        }
        const data = (await res.json()) as { connected?: boolean; accessToken?: string };
        return data.connected && data.accessToken ? data.accessToken : null;
      },
      {
        onStateChange: (snapshot) => controller.handleAdapterUpdate('spotify', snapshot),
        onTrackEnd: () => {
          void controller.handleTrackEnded('spotify');
        },
        onError: (message) => {
          void controller.handleAdapterError('spotify', message);
        },
        onStatusChange: (status) => {
          controller.setProviderStatus('spotify', status);
        },
      },
    );

    controller.registerAdapter(youtubeAdapter);
    controller.registerAdapter(spotifyAdapter);
    controller.setProviderStatus('youtube', 'ready');
    controller.setProviderStatus('spotify', initialSpotifyConnected ? 'ready' : 'disconnected');

    return () => {
      unsubscribe();
      unsubscribeUnembeddable();
      controller.destroy();
      controllerRef.current = null;
    };
  }, [initialSpotifyConnected, youtubeContainerRef]);

  return {
    controllerRef,
    playerState,
    unembeddableIds,
  };
}
