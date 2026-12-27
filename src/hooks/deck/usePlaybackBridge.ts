import { useEffect, useRef, useState } from 'react';
import { loadPlaybackPrefs } from '@/hooks/deck/useDeckPersistence';
import { getCrossfadeSeconds } from '@/lib/player/playbackErrors';
import { INITIAL_PLAYER_STATE, PlaybackController } from '@/lib/player/playbackController';
import { SpotifyPlaybackAdapter } from '@/lib/player/spotifyAdapter';
import { YouTubePlaybackAdapter } from '@/lib/player/youtubeAdapter';
import type { PlaybackDiagnosticsSnapshot, UnifiedPlayerState } from '@/types/player';
import type { Track } from '@/types/track';

export interface PlaybackBridgeParams {
  initialSpotifyConnected: boolean;
  youtubeContainerRef: React.RefObject<HTMLDivElement | null>;
  onControllerChange?: (controller: PlaybackController | null) => void;
  onTrackCompleted: (track: Track) => void;
  onShouldStopAtTrackEnd: () => boolean;
}

export interface PlaybackBridgeResult {
  playerState: UnifiedPlayerState;
  unembeddableIds: ReadonlySet<string>;
  diagnostics: PlaybackDiagnosticsSnapshot;
}

const INITIAL_DIAGNOSTICS: PlaybackDiagnosticsSnapshot = {
  activeSource: null,
  fallbackRecoveries: 0,
  unembeddableCount: 0,
  resolvedMatchesCount: 0,
  lastError: null,
  lastRecoveryAtMs: null,
};

export function usePlaybackBridge({
  initialSpotifyConnected,
  youtubeContainerRef,
  onControllerChange,
  onTrackCompleted,
  onShouldStopAtTrackEnd,
}: PlaybackBridgeParams): PlaybackBridgeResult {
  const [unembeddableIds, setUnembeddableIds] = useState<ReadonlySet<string>>(() => new Set());
  const [diagnostics, setDiagnostics] = useState<PlaybackDiagnosticsSnapshot>(INITIAL_DIAGNOSTICS);
  const [playerState, setPlayerState] = useState<UnifiedPlayerState>({
    ...INITIAL_PLAYER_STATE,
    providerStatus: {
      spotify: initialSpotifyConnected ? 'ready' : 'disconnected',
      youtube: 'ready',
    },
  });

  const onControllerChangeRef = useRef(onControllerChange);
  const onTrackCompletedRef = useRef(onTrackCompleted);
  const onShouldStopRef = useRef(onShouldStopAtTrackEnd);

  useEffect(() => {
    onControllerChangeRef.current = onControllerChange;
  }, [onControllerChange]);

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
    onControllerChangeRef.current?.(controller);

    const updateDiagnosticsIfChanged = () => {
      const next = controller.getDiagnostics();
      setDiagnostics((prev) =>
        prev.activeSource === next.activeSource &&
        prev.fallbackRecoveries === next.fallbackRecoveries &&
        prev.unembeddableCount === next.unembeddableCount &&
        prev.resolvedMatchesCount === next.resolvedMatchesCount &&
        prev.lastError === next.lastError &&
        prev.lastRecoveryAtMs === next.lastRecoveryAtMs
          ? prev
          : next,
      );
    };

    const unsubscribe = controller.subscribe((nextState) => {
      setPlayerState(nextState);
      updateDiagnosticsIfChanged();
    });
    const unsubscribeUnembeddable = controller.subscribeUnembeddable((ids) => {
      setUnembeddableIds(new Set(ids));
      updateDiagnosticsIfChanged();
    });

    return () => {
      unsubscribe();
      unsubscribeUnembeddable();
      controller.destroy();
      onControllerChangeRef.current?.(null);
    };
  }, [initialSpotifyConnected, youtubeContainerRef]);

  return {
    playerState,
    unembeddableIds,
    diagnostics,
  };
}
