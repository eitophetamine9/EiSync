import { useEffect, useRef, useState } from 'react';
import { loadPlaybackPrefs } from '@/hooks/deck/useDeckPersistence';
import { getCrossfadeSeconds } from '@/lib/player/playbackErrors';
import { INITIAL_PLAYER_STATE, PlaybackController } from '@/lib/player/playbackController';
import { SpotifyPlaybackAdapter } from '@/lib/player/spotifyAdapter';
import { YouTubePlaybackAdapter } from '@/lib/player/youtubeAdapter';
import type { UnifiedPlayerState } from '@/types/player';
import type { Track } from '@/types/track';

export interface PlaybackBridgeParams {
  initialSpotifyConnected: boolean;
  youtubeContainerRef: React.RefObject<HTMLDivElement | null>;
  controllerRef?: React.MutableRefObject<PlaybackController | null>;
  onTrackCompleted: (track: Track) => void;
  onShouldStopAtTrackEnd: () => boolean;
}

export interface PlaybackBridgeResult {
  controllerRef: React.RefObject<PlaybackController | null>;
  playerState: UnifiedPlayerState;
  unembeddableIds: ReadonlySet<string>;
}

export function usePlaybackBridge({
  initialSpotifyConnected,
  youtubeContainerRef,
  controllerRef: externalControllerRef,
  onTrackCompleted,
  onShouldStopAtTrackEnd,
}: PlaybackBridgeParams): PlaybackBridgeResult {
  const internalControllerRef = useRef<PlaybackController | null>(null);
  const controllerRef = externalControllerRef ?? internalControllerRef;
  const [unembeddableIds, setUnembeddableIds] = useState<ReadonlySet<string>>(() => new Set());
  const [playerState, setPlayerState] = useState<UnifiedPlayerState>({
    ...INITIAL_PLAYER_STATE,
    providerStatus: {
      spotify: initialSpotifyConnected ? 'ready' : 'disconnected',
      youtube: 'ready',
    },
  });

  const onTrackCompletedRef = useRef(onTrackCompleted);
  const onShouldStopRef = useRef(onShouldStopAtTrackEnd);

  useEffect(() => {
    onTrackCompletedRef.current = onTrackCompleted;
  }, [onTrackCompleted]);

  useEffect(() => {
    onShouldStopRef.current = onShouldStopAtTrackEnd;
  }, [onShouldStopAtTrackEnd]);

  useEffect(() => {
    const controller = new PlaybackController();
    controller.setProviderStatus(
      'spotify',
      initialSpotifyConnected ? 'ready' : 'disconnected',
    );

    const prefs = loadPlaybackPrefs();
    void controller.setVolume(prefs.volume);
    void controller.setPlaybackRate(prefs.playbackRate);
    controller.setRepeatMode(prefs.repeatMode);
    controller.setCrossfadeSeconds(getCrossfadeSeconds(prefs.crossfadeProfile));

    const handleEnded = () => {
      const finished = controller.getState().currentTrack;
      if (finished) {
        onTrackCompletedRef.current(finished);
      }
      if (onShouldStopRef.current()) {
        return;
      }
      void controller.next({ fromTrackEnd: true });
    };

    const spotifyAdapter = new SpotifyPlaybackAdapter({
      onProgress: (pos, dur) => controller.updateProgress(pos, dur),
      onTrackEnded: handleEnded,
      onStatusChange: (status, message) =>
        controller.setProviderStatus('spotify', status, message),
    });

    const youtubeAdapter = new YouTubePlaybackAdapter(
      () => youtubeContainerRef.current,
      {
        onProgress: (pos, dur) => controller.updateProgress(pos, dur),
        onTrackEnded: handleEnded,
        onStatusChange: (status, message) =>
          controller.setProviderStatus('youtube', status, message),
        onEmbedBlocked: (videoId) => {
          void controller.handleEmbedBlocked(videoId);
        },
        onStallTimeout: (videoId) => {
          void controller.handleStallTimeout(videoId);
        },
        onMuteStateChange: (isMuted) => {
          controller.setAudioMuted(isMuted);
        },
      },
    );

    controller.registerAdapter(spotifyAdapter);
    controller.registerAdapter(youtubeAdapter);
    controllerRef.current = controller;

    const unsubscribe = controller.subscribe((nextState) => {
      setPlayerState(nextState);
    });
    const unsubscribeUnembeddable = controller.subscribeUnembeddable((ids) => {
      setUnembeddableIds(new Set(ids));
    });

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
