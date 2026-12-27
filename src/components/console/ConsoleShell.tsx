'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AccountSettingsModal } from '@/components/console/AccountSettingsModal';
import { AiCommandBar } from '@/components/console/AiCommandBar';
import { CommandPalette, type CommandPaletteAction } from '@/components/console/CommandPalette';
import { DeckLiveAnnouncer } from '@/components/console/DeckLiveAnnouncer';
import { GuestMigrationBanner } from '@/components/console/GuestMigrationBanner';
import { LiveQueuePanel } from '@/components/console/LiveQueuePanel';
import { MyMixtapesDrawer } from '@/components/console/MyMixtapesDrawer';
import { OfflineStatusBanner } from '@/components/console/OfflineStatusBanner';
import {
  SessionStatusStrip,
  type DeckSideTab,
} from '@/components/console/SessionStatusStrip';
import { ShortcutOverlay } from '@/components/console/ShortcutOverlay';
import { SourcesTuningPanel } from '@/components/console/SourcesTuningPanel';
import { DECK_TOUR_STEPS, SpotlightTour } from '@/components/console/SpotlightTour';
import { TopBar } from '@/components/console/TopBar';
import { TransportBar } from '@/components/console/TransportBar';
import { ZenModeOverlay } from '@/components/console/ZenModeOverlay';
import { SonicFiligree } from '@/components/ui/SonicFiligree';
import { ToastStack, type ToastNotification } from '@/components/ui/ToastStack';
import { useCrateManager } from '@/hooks/deck/useCrateManager';
import {
  countLocalGuestTracks,
  savePlaybackPrefs,
} from '@/hooks/deck/useDeckPersistence';
import { useDeckModals } from '@/hooks/deck/useDeckModals';
import { useOfflineStatus } from '@/hooks/deck/useOfflineStatus';
import { usePlaybackBridge } from '@/hooks/deck/usePlaybackBridge';
import {
  computeQueueDiffIds,
  reconcilePinnedSlotsAfterBulkRemove,
  reconcilePinnedSlotsAfterReorder,
} from '@/hooks/deck/useQueueActions';
import { deduplicateCrateTracks } from '@/lib/crateHealthAnalyzer';
import { getCrossfadeSeconds, inferCrossfadeProfile } from '@/lib/player/playbackErrors';
import { STARTER_TRACK_POOL, STARTER_VIBE_PRESETS } from '@/lib/demoCatalog';
import { parseStoredCuesMap, upsertTrackCue } from '@/lib/cueStore';
import { applyDjToneProfile, DJ_TONE_PROFILES } from '@/lib/djToneProfiles';
import type { PlaybackController } from '@/lib/player/playbackController';
import { useMediaSession } from '@/lib/player/useMediaSession';
import { usePlaybackShortcuts } from '@/lib/player/usePlaybackShortcuts';
import { useSleepTimer } from '@/lib/player/useSleepTimer';
import { buildDynamicQueue } from '@/lib/queueEngine';
import {
  generateUniquePlaylistName,
  mergePlaylistsDeduplicated,
} from '@/lib/playlistUtils';
import type { EiSyncBackupPayload } from '@/lib/sessionBackup';
import type { HistoryJournalEntry } from '@/lib/setlistExport';
import {
  DEFAULT_STUDIO_THEME,
  parseStudioThemePrefs,
  type StudioThemePrefs,
} from '@/lib/studioTheme';
import { decodeVibeSearchParams, encodeVibeSearchParams } from '@/lib/vibeShare';
import {
  DEFAULT_LISTENING_GUARDRAILS,
  type BehaviorSignal,
  type BehaviorSignalKind,
  type IntentConfigResult,
  type ListeningGuardrails,
  type PinnedQueueSlot,
  type QueueConfig,
  type VibePreset,
} from '@/types/queue';
import type { Track, TrackCuePoint } from '@/types/track';

type MobileDeckTab = 'queue' | 'sources';

const TOUR_STORAGE_KEY = 'eisync_tour_dismissed';
const PLAYLIST_STORAGE_KEY = 'eisync_saved_playlists_v2';
const GUEST_CRATES_DIRTY_KEY = 'eisync_guest_crates_dirty_v1';
const LEGACY_PLAYLIST_STORAGE_KEY = 'eisync_saved_playlist';
const BLOCKED_ARTISTS_STORAGE_KEY = 'eisync_blocked_artists';
const GUARDRAILS_STORAGE_KEY = 'eisync_listening_guardrails';
const HISTORY_JOURNAL_STORAGE_KEY = 'eisync_history_journal_v1';
const TRACK_CUES_STORAGE_KEY = 'eisync_track_cues_v1';
const STUDIO_THEME_STORAGE_KEY = 'eisync_studio_theme_v1';
const MIXTAPE_CLONE_STORAGE_KEY = 'eisync_pending_mixtape_clone';
const DEFAULT_PLAYLIST_NAME = 'My Playlist';
const EARLY_SKIP_THRESHOLD_MS = 20_000;

function subscribeTourStorage(callback: () => void): () => void {
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
}

function readTourDismissedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === '1';
  } catch {
    return true;
  }
}

function readTourServerSnapshot(): boolean {
  return true;
}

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
  const [activeSideTab, setActiveSideTab] = useState<DeckSideTab>('sources');
  const tourDismissed = useSyncExternalStore(
    subscribeTourStorage,
    readTourDismissedSnapshot,
    readTourServerSnapshot,
  );
  const [tourOpenOverride, setTourOpenOverride] = useState<boolean | null>(null);
  const {
    shortcutsOpen,
    zenModeOpen,
    commandPaletteOpen,
    accountSettingsOpen,
    mixtapesDrawerOpen,
    hasAnyModalOpen,
    setShortcutsOpen,
    setZenModeOpen,
    setCommandPaletteOpen,
    setAccountSettingsOpen,
    setMixtapesDrawerOpen,
  } = useDeckModals();
  const isOffline = useOfflineStatus();
  const [guestMigrationDismissed, setGuestMigrationDismissed] = useState(false);
  const [guestMigrating, setGuestMigrating] = useState(false);
  const [pendingGuestPlaylists, setPendingGuestPlaylists] = useState<Record<string, Track[]>>({});
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [themePrefs, setThemePrefs] = useState<StudioThemePrefs>(DEFAULT_STUDIO_THEME);
  const tourOpen = tourOpenOverride ?? !tourDismissed;
  const [tourStepIndex, setTourStepIndex] = useState(0);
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
    guardrails: DEFAULT_LISTENING_GUARDRAILS,
  });
  const [behaviorSignals, setBehaviorSignals] = useState<BehaviorSignal[]>([]);
  const [savedPlaylists, setSavedPlaylists] = useState<Record<string, Track[]>>({
    [DEFAULT_PLAYLIST_NAME]: [],
  });
  const [activePlaylistName, setActivePlaylistName] = useState<string>(DEFAULT_PLAYLIST_NAME);
  const [contextStack, setContextStack] = useState<string[]>([]);
  const [blockedArtists, setBlockedArtists] = useState<string[]>([]);
  const [pinnedSlots, setPinnedSlots] = useState<PinnedQueueSlot[]>([]);
  const [historyJournal, setHistoryJournal] = useState<HistoryJournalEntry[]>([]);
  const [cuesByTrack, setCuesByTrack] = useState<Record<string, TrackCuePoint[]>>({});
  const [radioAutoplay, setRadioAutoplay] = useState(true);
  const lastLoggedTrackIdRef = useRef<string | null>(null);
  const [lastIntentReasoning, setLastIntentReasoning] = useState<string | null>(null);
  const [lastIntentProvider, setLastIntentProvider] = useState<'gemini' | 'heuristic' | null>(
    null,
  );
  const [selectedQueueIndex, setSelectedQueueIndex] = useState(0);

  const controllerRef = useRef<PlaybackController | null>(null);
  const youtubeContainerRef = useRef<HTMLDivElement | null>(null);
  const onTrackCompletedRef = useRef<(track: Track) => void>(() => undefined);
  const onShouldStopRef = useRef<() => boolean>(() => false);
  const {
    playerState,
    unembeddableIds,
    diagnostics: diagnosticsSnapshot,
  } = usePlaybackBridge({
    initialSpotifyConnected,
    youtubeContainerRef,
    onControllerChange: (controller) => {
      controllerRef.current = controller;
    },
    onTrackCompleted: (finished) => onTrackCompletedRef.current(finished),
    onShouldStopAtTrackEnd: () => onShouldStopRef.current(),
  });
  const prefetchInFlightRef = useRef(false);
  const lastPrefetchAtRef = useRef(0);
  const lastNonZeroVolumeRef = useRef(0.8);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, options?: Omit<ToastNotification, 'id' | 'message'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, ...options }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3200);
    },
    [],
  );

  const handleThemePrefsChange = useCallback((next: StudioThemePrefs) => {
    setThemePrefs(next);
    try {
      window.localStorage.setItem(STUDIO_THEME_STORAGE_KEY, JSON.stringify(next));
    } catch {
      void 0;
    }
  }, []);

  useEffect(() => {
    const handlePaletteShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handlePaletteShortcut);
    return () => window.removeEventListener('keydown', handlePaletteShortcut);
  }, [setCommandPaletteOpen]);

  const recordBehaviorSignal = useCallback(
    (track: Track, kind: BehaviorSignalKind) => {
      setBehaviorSignals((prev) => [
        ...prev.slice(-39),
        {
          trackId: track.id,
          artist: track.artist,
          moodTags: track.moodTags,
          energy: track.energy,
          kind,
          timestampMs: Date.now(),
        },
      ]);
      if (userEmail) {
        void fetch('/api/signals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trackId: track.id,
            artist: track.artist,
            kind,
            energy: track.energy,
            moodTags: track.moodTags,
          }),
        }).catch(() => undefined);
      }
    },
    [userEmail],
  );

  useEffect(() => {
    const decoded = decodeVibeSearchParams(window.location.search);
    if (!decoded) {
      return;
    }

    let active = true;
    const nextPatch = decoded.configPatch;

    if (decoded.prompt) {
      void fetch(`/api/music/discover?q=${encodeURIComponent(decoded.prompt)}&limit=8`)
        .then(async (res) => {
          if (!res.ok) {
            return [] as Track[];
          }
          const data = (await res.json()) as { tracks?: Track[] };
          return Array.isArray(data.tracks) ? data.tracks : [];
        })
        .then((tracks) => {
          if (!active) {
            return;
          }
          setActivePresetId(null);
          setContextStack(decoded.contextStack);
          setLastIntentReasoning(`Loaded shared vibe: "${decoded.contextStack.join(' + ') || decoded.prompt}"`);
          setConfig((prev) => ({ ...prev, ...nextPatch }));
          if (tracks.length > 0) {
            setPoolTracks((prev) => {
              const starterIds = new Set(STARTER_TRACK_POOL.map((item) => item.id));
              const custom = prev.filter((item) => !starterIds.has(item.id));
              return [...tracks, ...custom];
            });
          }
        })
        .catch(() => undefined);
    } else {
      void Promise.resolve().then(() => {
        if (!active) {
          return;
        }
        setActivePresetId(null);
        setConfig((prev) => ({ ...prev, ...nextPatch }));
      });
    }

    return () => {
      active = false;
    };
  }, []);

  const {
    names: rawCrateNames,
    activeTracks: savedPlaylist,
    totalSavedTracks,
  } = useCrateManager(savedPlaylists, activePlaylistName);

  const playlistNames = useMemo(
    () => (rawCrateNames.length > 0 ? rawCrateNames : [DEFAULT_PLAYLIST_NAME]),
    [rawCrateNames],
  );

  useEffect(() => {
    if (userEmail || totalSavedTracks === 0) {
      return;
    }
    try {
      window.localStorage.setItem(GUEST_CRATES_DIRTY_KEY, '1');
    } catch {
      void 0;
    }
  }, [totalSavedTracks, userEmail]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      try {
        const rawV2 = window.localStorage.getItem(PLAYLIST_STORAGE_KEY);
        if (rawV2) {
          const parsed = JSON.parse(rawV2) as Record<string, Track[]>;
          if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
            setSavedPlaylists(parsed);
            return;
          }
        }
        const legacyRaw = window.localStorage.getItem(LEGACY_PLAYLIST_STORAGE_KEY);
        if (legacyRaw) {
          const parsed = JSON.parse(legacyRaw) as Track[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSavedPlaylists({ [DEFAULT_PLAYLIST_NAME]: parsed });
          }
        }
      } catch {
        return;
      }
    });

    if (userEmail) {
      void fetch('/api/playlist')
        .then(async (res) => {
          if (!res.ok) {
            return;
          }
          const data = (await res.json()) as {
            playlists?: Record<string, Track[]>;
            tracks?: Track[];
          };
          if (!active) {
            return;
          }
          if (data.playlists && Object.keys(data.playlists).length > 0) {
            const keys = Object.keys(data.playlists);
            setSavedPlaylists(data.playlists);
            setActivePlaylistName((current) =>
              data.playlists && data.playlists[current] ? current : (keys[0] ?? DEFAULT_PLAYLIST_NAME),
            );
          } else if (Array.isArray(data.tracks) && data.tracks.length > 0) {
            setSavedPlaylists({ [DEFAULT_PLAYLIST_NAME]: data.tracks });
            setActivePlaylistName(DEFAULT_PLAYLIST_NAME);
          }
        })
        .catch(() => undefined);
    }

    return () => {
      active = false;
    };
  }, [userEmail]);

  const handleCreatePlaylist = useCallback((rawName: string) => {
    const cleaned = rawName.trim().slice(0, 60);
    if (!cleaned) {
      return;
    }
    setSavedPlaylists((prev) => {
      const next = prev[cleaned] ? prev : { ...prev, [cleaned]: [] };
      try {
        window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        void 0;
      }
      return next;
    });
    setActivePlaylistName(cleaned);
  }, []);

  const handleRenamePlaylist = useCallback(
    (fromName: string, toName: string) => {
      const cleaned = toName.trim().slice(0, 60);
      if (!cleaned || cleaned === fromName) {
        return;
      }
      setSavedPlaylists((prev) => {
        const sourceTracks = prev[fromName] ?? [];
        const existingTarget = prev[cleaned] ?? [];
        const merged = mergePlaylistsDeduplicated(existingTarget, sourceTracks);
        const next: Record<string, Track[]> = {};
        for (const [key, list] of Object.entries(prev)) {
          if (key !== fromName) {
            next[key] = list;
          }
        }
        next[cleaned] = merged;
        try {
          window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          void 0;
        }
        return next;
      });
      setActivePlaylistName(cleaned);
      if (userEmail) {
        void fetch('/api/playlist', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fromName, toName: cleaned }),
        }).catch(() => undefined);
      }
    },
    [userEmail],
  );

  const handleDeletePlaylist = useCallback(
    (name: string) => {
      const keys = Object.keys(savedPlaylists);
      if (keys.length <= 1) {
        return;
      }
      const next: Record<string, Track[]> = {};
      for (const [key, list] of Object.entries(savedPlaylists)) {
        if (key !== name) {
          next[key] = list;
        }
      }
      const fallback = Object.keys(next)[0] ?? DEFAULT_PLAYLIST_NAME;
      setSavedPlaylists(next);
      setActivePlaylistName(fallback);
      try {
        window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        void 0;
      }
      if (userEmail) {
        const qs = new URLSearchParams({ playlistName: name, all: '1' });
        void fetch(`/api/playlist?${qs.toString()}`, { method: 'DELETE' }).catch(() => undefined);
      }
    },
    [savedPlaylists, userEmail],
  );

  const handleDuplicatePlaylist = useCallback(
    (name: string) => {
      const sourceTracks = savedPlaylists[name] ?? [];
      const copyName = generateUniquePlaylistName(`${name} Copy`, Object.keys(savedPlaylists));
      const next = { ...savedPlaylists, [copyName]: [...sourceTracks] };
      setSavedPlaylists(next);
      setActivePlaylistName(copyName);
      try {
        window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        void 0;
      }
    },
    [savedPlaylists],
  );

  const handleShareMixtape = useCallback(
    async (title: string, tracks: Track[]): Promise<string | null> => {
      if (tracks.length === 0) {
        return null;
      }
      try {
        const res = await fetch('/api/mixtapes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, tracks }),
        });
        if (!res.ok) {
          return null;
        }
        const data = (await res.json()) as { url?: string };
        return data.url ? `${window.location.origin}${data.url}` : null;
      } catch {
        return null;
      }
    },
    [],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('cloneMixtape') !== '1') {
      return;
    }
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      try {
        const raw = window.localStorage.getItem(MIXTAPE_CLONE_STORAGE_KEY);
        window.localStorage.removeItem(MIXTAPE_CLONE_STORAGE_KEY);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw) as { title?: string; tracks?: Track[] };
        if (!Array.isArray(parsed.tracks) || parsed.tracks.length === 0) {
          return;
        }
        const tracksToImport = parsed.tracks;
        const targetName = (parsed.title?.trim() || 'Cloned Mixtape').slice(0, 60);
        setSavedPlaylists((prev) => {
          const uniqueName = generateUniquePlaylistName(targetName, Object.keys(prev));
          const next = { ...prev, [uniqueName]: tracksToImport };
          window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
          return next;
        });
        setActivePlaylistName(targetName);
        setPoolTracks((prev) => mergePlaylistsDeduplicated(tracksToImport, prev));
        setActiveSideTab('playlist');
      } catch {
        return;
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleSaveTrack = useCallback(
    (track: Track) => {
      const currentList = savedPlaylists[activePlaylistName] ?? [];
      const removed = currentList.some((item) => item.id === track.id);
      const nextList = removed
        ? currentList.filter((item) => item.id !== track.id)
        : [track, ...currentList].slice(0, 200);
      const nextMap = { ...savedPlaylists, [activePlaylistName]: nextList };
      setSavedPlaylists(nextMap);
      try {
        window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(nextMap));
      } catch {
        void 0;
      }

      if (userEmail) {
        if (removed) {
          const qs = new URLSearchParams({
            trackId: track.id,
            playlistName: activePlaylistName,
          });
          void fetch(`/api/playlist?${qs.toString()}`, {
            method: 'DELETE',
          }).catch(() => undefined);
        } else {
          void fetch('/api/playlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ track, playlistName: activePlaylistName }),
          }).catch(() => undefined);
        }
      }
    },
    [activePlaylistName, savedPlaylists, userEmail],
  );

  const savedPlaylistIds = useMemo(
    () => new Set(savedPlaylist.map((item) => item.id)),
    [savedPlaylist],
  );

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      try {
        const rawGuardrails = window.localStorage.getItem(GUARDRAILS_STORAGE_KEY);
        if (rawGuardrails) {
          const parsedGuardrails = JSON.parse(rawGuardrails) as Partial<ListeningGuardrails>;
          if (parsedGuardrails && typeof parsedGuardrails === 'object') {
            setConfig((prev) => ({
              ...prev,
              guardrails: {
                maxDurationMin:
                  typeof parsedGuardrails.maxDurationMin === 'number' &&
                  Number.isFinite(parsedGuardrails.maxDurationMin) &&
                  parsedGuardrails.maxDurationMin > 0
                    ? parsedGuardrails.maxDurationMin
                    : null,
                excludeLive: Boolean(parsedGuardrails.excludeLive),
                excludeRemix: Boolean(parsedGuardrails.excludeRemix),
                djFlowLock: Boolean(parsedGuardrails.djFlowLock),
              },
            }));
          }
        }
        const rawHistory = window.localStorage.getItem(HISTORY_JOURNAL_STORAGE_KEY);
        if (rawHistory) {
          const parsedHistory = JSON.parse(rawHistory) as unknown;
          if (Array.isArray(parsedHistory)) {
            const validEntries = parsedHistory
              .filter(
                (entry): entry is HistoryJournalEntry =>
                  Boolean(entry) &&
                  typeof (entry as HistoryJournalEntry).playedAtMs === 'number' &&
                  Boolean((entry as HistoryJournalEntry).track?.id),
              )
              .slice(0, 120);
            if (validEntries.length > 0) {
              setHistoryJournal(validEntries);
            }
          }
        }
        const parsedTheme = parseStudioThemePrefs(
          window.localStorage.getItem(STUDIO_THEME_STORAGE_KEY),
        );
        setThemePrefs(parsedTheme);
        const rawCues = window.localStorage.getItem(TRACK_CUES_STORAGE_KEY);
        const parsedCues = parseStoredCuesMap(rawCues);
        if (Object.keys(parsedCues).length > 0) {
          setCuesByTrack(parsedCues);
        }
        const raw = window.localStorage.getItem(BLOCKED_ARTISTS_STORAGE_KEY);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          const cleaned = parsed
            .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
            .slice(0, 100);
          if (cleaned.length > 0) {
            setBlockedArtists(cleaned);
          }
        }
      } catch {
        return;
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!userEmail) {
      return;
    }
    let active = true;
    void fetch('/api/signals')
      .then(async (res) => {
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as { signals?: BehaviorSignal[] };
        if (active && Array.isArray(data.signals) && data.signals.length > 0) {
          setBehaviorSignals(data.signals.slice(-40));
          const serverBlocked = Array.from(
            new Set(
              data.signals
                .filter((sig) => sig.kind === 'blocked_artist' && sig.artist.trim().length > 0)
                .map((sig) => sig.artist.trim()),
            ),
          );
          if (serverBlocked.length > 0) {
            setBlockedArtists((prev) => {
              const lower = new Set(prev.map((a) => a.toLowerCase()));
              const merged = [...prev];
              for (const artist of serverBlocked) {
                if (!lower.has(artist.toLowerCase())) {
                  lower.add(artist.toLowerCase());
                  merged.push(artist);
                }
              }
              return merged;
            });
          }
        }
      })
      .catch(() => undefined);
    if (userEmail) {
      void fetch('/api/tracks/cues')
        .then(async (res) => {
          if (!res.ok) {
            return;
          }
          const data = (await res.json()) as { cues?: TrackCuePoint[] };
          if (active && Array.isArray(data.cues) && data.cues.length > 0) {
            const grouped: Record<string, TrackCuePoint[]> = {};
            for (const cue of data.cues) {
              const bucket = grouped[cue.trackId] ?? [];
              bucket.push(cue);
              grouped[cue.trackId] = bucket;
            }
            setCuesByTrack((prev) => ({ ...prev, ...grouped }));
          }
        })
        .catch(() => undefined);
      void fetch('/api/history')
        .then(async (res) => {
          if (!res.ok) {
            return;
          }
          const data = (await res.json()) as { entries?: HistoryJournalEntry[] };
          if (active && Array.isArray(data.entries) && data.entries.length > 0) {
            setHistoryJournal(data.entries.slice(0, 120));
          }
        })
        .catch(() => undefined);
    }

    return () => {
      active = false;
    };
  }, [userEmail]);

  useEffect(() => {
    const activeTrack = playerState.currentTrack;
    if (!activeTrack || lastLoggedTrackIdRef.current === activeTrack.id) {
      return;
    }
    lastLoggedTrackIdRef.current = activeTrack.id;
    const entry: HistoryJournalEntry = { track: activeTrack, playedAtMs: Date.now() };
    void Promise.resolve().then(() => {
      setHistoryJournal((prev) => {
        const next = [entry, ...prev].slice(0, 120);
        try {
          window.localStorage.setItem(HISTORY_JOURNAL_STORAGE_KEY, JSON.stringify(next));
        } catch {
          void 0;
        }
        return next;
      });
    });
    if (userEmail) {
      void fetch('/api/history', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ track: activeTrack }),
      }).catch(() => undefined);
    }
  }, [playerState.currentTrack, userEmail]);

  const journalTimestampsMs = useMemo(
    () => historyJournal.map((item) => item.playedAtMs),
    [historyJournal],
  );

  const activeTrackCues = useMemo(
    () => (playerState.currentTrack ? (cuesByTrack[playerState.currentTrack.id] ?? []) : []),
    [cuesByTrack, playerState.currentTrack],
  );

  const handleAddCue = useCallback(
    (positionMs: number, label: string) => {
      const active = controllerRef.current?.getState().currentTrack;
      if (!active) {
        return;
      }
      const existing = cuesByTrack[active.id] ?? [];
      const updated = upsertTrackCue(existing, active.id, positionMs, label, active.durationMs);
      const nextMap = { ...cuesByTrack, [active.id]: updated };
      setCuesByTrack(nextMap);
      try {
        window.localStorage.setItem(TRACK_CUES_STORAGE_KEY, JSON.stringify(nextMap));
      } catch {
        void 0;
      }
      const created = updated.find((cue) => Math.abs(cue.positionMs - positionMs) < 1000);
      pushToast(`Dropped cue "${label}"`, { tone: 'cyan' });
      if (userEmail && created) {
        void fetch('/api/tracks/cues', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(created),
        }).catch(() => undefined);
      }
    },
    [cuesByTrack, pushToast, userEmail],
  );

  const handleDeleteCue = useCallback(
    (cueId: string) => {
      const active = controllerRef.current?.getState().currentTrack;
      if (!active) {
        return;
      }
      const existing = cuesByTrack[active.id] ?? [];
      const updated = existing.filter((cue) => cue.id !== cueId);
      const nextMap = { ...cuesByTrack, [active.id]: updated };
      setCuesByTrack(nextMap);
      try {
        window.localStorage.setItem(TRACK_CUES_STORAGE_KEY, JSON.stringify(nextMap));
      } catch {
        void 0;
      }
      if (userEmail) {
        const qs = new URLSearchParams({ id: cueId });
        void fetch(`/api/tracks/cues?${qs.toString()}`, { method: 'DELETE' }).catch(() => undefined);
      }
      pushToast('Removed cue point', { tone: 'accent' });
    },
    [cuesByTrack, pushToast, userEmail],
  );

  const blockedArtistsSet = useMemo(
    () => new Set(blockedArtists.map((artist) => artist.trim().toLowerCase())),
    [blockedArtists],
  );

  const handleBlockArtist = useCallback(
    (artist: string) => {
      const cleaned = artist.trim();
      if (!cleaned) {
        return;
      }
      const lower = cleaned.toLowerCase();
      setBlockedArtists((prev) => {
        if (prev.some((item) => item.toLowerCase() === lower)) {
          return prev;
        }
        const next = [...prev, cleaned].slice(-100);
        try {
          window.localStorage.setItem(BLOCKED_ARTISTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          void 0;
        }
        return next;
      });
      setBehaviorSignals((prev) => [
        ...prev.slice(-39),
        {
          trackId: `artist:${lower.slice(0, 120)}`,
          artist: cleaned,
          moodTags: [],
          energy: null,
          kind: 'blocked_artist',
          timestampMs: Date.now(),
        },
      ]);
      if (userEmail) {
        void fetch('/api/signals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trackId: `artist:${lower.slice(0, 120)}`,
            artist: cleaned,
            kind: 'blocked_artist',
            energy: null,
            moodTags: [],
          }),
        }).catch(() => undefined);
      }
      const current = controllerRef.current?.getState().currentTrack;
      if (current && current.artist.trim().toLowerCase() === lower) {
        void controllerRef.current?.next();
      }
    },
    [userEmail],
  );

  const handleUnblockArtist = useCallback(
    (artist: string) => {
      const lower = artist.trim().toLowerCase();
      setBlockedArtists((prev) => {
        const next = prev.filter((item) => item.toLowerCase() !== lower);
        try {
          window.localStorage.setItem(BLOCKED_ARTISTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          void 0;
        }
        return next;
      });
      setBehaviorSignals((prev) =>
        prev.filter(
          (sig) => !(sig.kind === 'blocked_artist' && sig.artist.trim().toLowerCase() === lower),
        ),
      );
      if (userEmail) {
        const qs = new URLSearchParams({ artist });
        void fetch(`/api/signals?${qs.toString()}`, {
          method: 'DELETE',
        }).catch(() => undefined);
      }
    },
    [userEmail],
  );

  const {
    sleepState,
    startMinutes: handleStartSleepMinutes,
    setEndOfTrack: handleSetSleepEndOfTrack,
    cancel: handleCancelSleepTimer,
    notifyTrackEnded,
  } = useSleepTimer(() => {
    void controllerRef.current?.fadeOutAndPause(4000);
  });

  const notifyTrackEndedRef = useRef(notifyTrackEnded);
  useEffect(() => {
    notifyTrackEndedRef.current = notifyTrackEnded;
  }, [notifyTrackEnded]);

  useEffect(() => {
    onTrackCompletedRef.current = (finished) => recordBehaviorSignal(finished, 'completed');
  }, [recordBehaviorSignal]);

  useEffect(() => {
    onShouldStopRef.current = () => notifyTrackEndedRef.current();
  }, []);

  useEffect(() => {
    if (!userEmail) {
      return;
    }
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) {
        return;
      }
      try {
        if (window.localStorage.getItem(GUEST_CRATES_DIRTY_KEY) !== '1') {
          return;
        }
        const raw = window.localStorage.getItem(PLAYLIST_STORAGE_KEY);
        if (!raw) {
          return;
        }
        const parsed = JSON.parse(raw) as Record<string, Track[]>;
        const counts = countLocalGuestTracks(parsed);
        if (counts.trackCount > 0) {
          setPendingGuestPlaylists(parsed);
        }
      } catch {
        void 0;
      }
    });
    return () => {
      active = false;
    };
  }, [userEmail]);

  const guestCounts = useMemo(
    () => countLocalGuestTracks(pendingGuestPlaylists),
    [pendingGuestPlaylists],
  );

  const handleMigrateGuestData = useCallback(async () => {
    if (!userEmail || guestMigrating || guestCounts.trackCount === 0) {
      return;
    }
    setGuestMigrating(true);
    try {
      const res = await fetch('/api/account/migrate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playlists: pendingGuestPlaylists,
          cues: cuesByTrack,
        }),
      });
      if (!res.ok) {
        pushToast('Could not sync local crates to your account.', { tone: 'accent' });
        return;
      }
      const data = (await res.json()) as { migratedTracks?: number; migratedCues?: number };
      const migratedCopy = pendingGuestPlaylists;
      setSavedPlaylists((prev) => {
        const merged: Record<string, Track[]> = { ...prev };
        for (const [name, tracks] of Object.entries(migratedCopy)) {
          merged[name] = mergePlaylistsDeduplicated(merged[name] ?? [], tracks);
        }
        return merged;
      });
      setPendingGuestPlaylists({});
      setGuestMigrationDismissed(true);
      try {
        window.localStorage.removeItem(GUEST_CRATES_DIRTY_KEY);
      } catch {
        void 0;
      }
      pushToast(
        `Synced ${data.migratedTracks ?? guestCounts.trackCount} track(s) and ${data.migratedCues ?? 0} cue(s) to your cloud account.`,
        { tone: 'cyan' },
      );
    } finally {
      setGuestMigrating(false);
    }
  }, [cuesByTrack, guestCounts.trackCount, guestMigrating, pendingGuestPlaylists, pushToast, userEmail]);

  const handleClearHistory = useCallback(async () => {
    setHistoryJournal([]);
    try {
      window.localStorage.removeItem(HISTORY_JOURNAL_STORAGE_KEY);
    } catch {
      void 0;
    }
    if (userEmail) {
      await fetch('/api/history', { method: 'DELETE' }).catch(() => undefined);
    }
  }, [userEmail]);

  const pinnedTrackIds = useMemo(
    () => new Set(pinnedSlots.map((slot) => slot.trackId)),
    [pinnedSlots],
  );

  const handleTogglePinTrack = useCallback((trackId: string, index: number) => {
    setPinnedSlots((prev) => {
      if (prev.some((slot) => slot.trackId === trackId)) {
        return prev.filter((slot) => slot.trackId !== trackId);
      }
      return [...prev, { trackId, index }];
    });
  }, []);

  const handleRemoveQueueItem = useCallback(
    (index: number) => {
      const removed = controllerRef.current?.removeQueueItem(index);
      if (removed) {
        setPinnedSlots((prev) => prev.filter((slot) => slot.trackId !== removed.track.id));
        pushToast(`Removed "${removed.track.title}"`, {
          tone: 'accent',
          actionLabel: 'Undo',
          onAction: () => {
            controllerRef.current?.undoQueueChange();
          },
        });
      }
    },
    [pushToast],
  );

  const handleUndoQueueChange = useCallback(() => {
    if (controllerRef.current?.undoQueueChange()) {
      pushToast('Restored previous queue snapshot', { tone: 'cyan' });
    }
  }, [pushToast]);

  const rebuildQueue = useCallback(
    (
      nextConfig: QueueConfig,
      nextPool: Track[],
      signals: BehaviorSignal[],
      blockedIds: ReadonlySet<string>,
      blockedArtistNames: ReadonlySet<string>,
      pins: PinnedQueueSlot[],
    ) => {
      const controller = controllerRef.current;
      const current = controller?.getState().currentTrack ?? null;
      const history = controller?.getState().history ?? [];
      const built = buildDynamicQueue({
        candidates: nextPool,
        config: nextConfig,
        currentTrack: current,
        recentHistory: history,
        behaviorSignals: signals,
        excludedVideoIds: blockedIds,
        blockedArtists: blockedArtistNames,
        pinnedSlots: pins,
      });
      controller?.setQueue(built);
      setSelectedQueueIndex((prev) =>
        built.length === 0 ? 0 : Math.min(prev, built.length - 1),
      );
    },
    [],
  );

  const pinnedSlotsRef = useRef<PinnedQueueSlot[]>(pinnedSlots);
  useEffect(() => {
    pinnedSlotsRef.current = pinnedSlots;
  }, [pinnedSlots]);

  useEffect(() => {
    rebuildQueue(
      config,
      poolTracks,
      behaviorSignals,
      unembeddableIds,
      blockedArtistsSet,
      pinnedSlotsRef.current,
    );
  }, [
    config,
    poolTracks,
    behaviorSignals,
    unembeddableIds,
    blockedArtistsSet,
    rebuildQueue,
  ]);

  useEffect(() => {
    if (!radioAutoplay || playerState.queue.length >= 4 || poolTracks.length === 0) {
      return;
    }
    const now = Date.now();
    if (prefetchInFlightRef.current || now - lastPrefetchAtRef.current < 30_000) {
      return;
    }
    prefetchInFlightRef.current = true;
    lastPrefetchAtRef.current = now;
    const excludeIds = poolTracks.map((track) => track.id).slice(0, 60);

    void fetch('/api/youtube/prefetch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        moods: config.moodFilters,
        bpmFloor: config.bpmRange.min,
        bpmCeiling: config.bpmRange.max,
        excludeIds,
        limit: 6,
      }),
    })
      .then(async (res) => {
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as { tracks?: Track[] };
        const incoming = Array.isArray(data.tracks) ? data.tracks : [];
        if (incoming.length === 0) {
          return;
        }
        const midpointBpm = Math.round((config.bpmRange.min + config.bpmRange.max) / 2);
        setPoolTracks((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          const additions = incoming
            .filter(
              (item) =>
                !seen.has(item.id) &&
                !unembeddableIds.has(item.sourceId) &&
                !blockedArtistsSet.has(item.artist.trim().toLowerCase()),
            )
            .map((item) => ({
              ...item,
              moodTags: item.moodTags.length > 0 ? item.moodTags : config.moodFilters,
              energy: item.energy ?? config.targetEnergy,
              bpm: item.bpm ?? midpointBpm,
            }));
          return additions.length > 0 ? [...prev, ...additions] : prev;
        });
      })
      .catch(() => undefined)
      .finally(() => {
        prefetchInFlightRef.current = false;
      });
  }, [
    blockedArtistsSet,
    config,
    playerState.queue.length,
    poolTracks,
    radioAutoplay,
    unembeddableIds,
  ]);

  const handleCloseTour = () => {
    setTourOpenOverride(false);
    try {
      window.localStorage.setItem(TOUR_STORAGE_KEY, '1');
    } catch {
      return;
    }
  };

  const handleTourStepChange = (nextIndex: number) => {
    setTourStepIndex(nextIndex);
    const step = DECK_TOUR_STEPS[nextIndex];
    if (step?.id === 'sources-tuning') {
      setMobileTab('sources');
    } else if (step?.id === 'explainable-queue') {
      setMobileTab('queue');
    }
  };

  const handleConfigChange = (nextConfig: QueueConfig) => {
    setActivePresetId(null);
    setConfig(nextConfig);
    if (nextConfig.guardrails) {
      try {
        window.localStorage.setItem(GUARDRAILS_STORAGE_KEY, JSON.stringify(nextConfig.guardrails));
      } catch {
        void 0;
      }
    }
  };

  const handleApplyIntent = async (intent: IntentConfigResult) => {
    setActivePresetId(null);
    setLastIntentReasoning(intent.reasoning);
    setLastIntentProvider(intent.provider);
    if (Array.isArray(intent.contextStack)) {
      setContextStack(intent.contextStack);
    }
    const nextConfig: QueueConfig = {
      ...config,
      moodFilters: intent.moods,
      targetEnergy: intent.targetEnergy,
      energyTolerance: intent.energyBand,
      bpmRange: { min: intent.bpmFloor, max: intent.bpmCeiling },
      arcMode: intent.sessionArc,
    };
    setConfig(nextConfig);

    const queries = intent.searchQueries.slice(0, 3);
    const recommendedTracks = intent.recommendedTracks ?? [];
    const excludeTerms = intent.excludeTerms ?? [];
    let nextPool = poolTracks;

    if (queries.length > 0 || recommendedTracks.length > 0) {
      const searchTasks: Array<Promise<Track[]>> = [
        fetch('/api/music/discover', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            recommendedTracks,
            searchQueries: queries,
            excludeTerms,
          }),
        })
          .then(async (res) => {
            if (!res.ok) {
              return [] as Track[];
            }
            const data = (await res.json()) as { tracks?: Track[] };
            return Array.isArray(data.tracks) ? data.tracks : [];
          })
          .catch(() => [] as Track[]),
      ];
      if (initialSpotifyConnected) {
        for (const query of queries.slice(0, 2)) {
          const encoded = encodeURIComponent(query);
          searchTasks.push(
            fetch(`/api/spotify/search?q=${encoded}&limit=6`)
              .then(async (res) => {
                if (!res.ok) {
                  return [] as Track[];
                }
                const data = (await res.json()) as { tracks?: Track[] };
                return Array.isArray(data.tracks) ? data.tracks : [];
              })
              .catch(() => [] as Track[]),
          );
        }
      }

      const batches = await Promise.all(searchTasks);
      const midpointBpm = Math.round((intent.bpmFloor + intent.bpmCeiling) / 2);
      const seen = new Set<string>();
      const curated: Track[] = [];

      for (const batch of batches) {
        for (const track of batch) {
          if (seen.has(track.id)) {
            continue;
          }
          if (track.source === 'youtube' && unembeddableIds.has(track.sourceId)) {
            continue;
          }
          if (blockedArtistsSet.has(track.artist.trim().toLowerCase())) {
            continue;
          }
          seen.add(track.id);
          curated.push({
            ...track,
            moodTags: track.moodTags.length > 0 ? track.moodTags : intent.moods,
            energy: track.energy ?? intent.targetEnergy,
            bpm: track.bpm ?? midpointBpm,
          });
        }
      }

      if (curated.length > 0) {
        nextPool = curated;
        setPoolTracks(nextPool);
      }
    }

    rebuildQueue(
      nextConfig,
      nextPool,
      behaviorSignals,
      unembeddableIds,
      blockedArtistsSet,
      pinnedSlots,
    );
    const nextTopTrack = controllerRef.current?.getState().queue[0]?.track;
    if (nextTopTrack) {
      void controllerRef.current?.playTrack(nextTopTrack);
    }
  };

  const handleMoreLikeThis = async (track: Track) => {
    const seedPrompt = `Songs similar to ${track.title} by ${track.artist}`;
    const recentSignals = behaviorSignals.slice(-10);
    try {
      const res = await fetch('/api/ai/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: seedPrompt,
          contextStack: [`Similar to ${track.artist} - ${track.title}`],
          behaviorSignals: recentSignals,
          sessionContext: {
            moods: config.moodFilters,
            targetEnergy: track.energy ?? config.targetEnergy,
            bpmFloor: config.bpmRange.min,
            bpmCeiling: config.bpmRange.max,
            arcMode: config.arcMode,
            currentTrackTitle: track.title,
            currentTrackArtist: track.artist,
          },
        }),
      });
      if (!res.ok) {
        return;
      }
      const data = (await res.json()) as IntentConfigResult;
      await handleApplyIntent({
        ...data,
        contextStack: [`Similar to ${track.title}`],
      });
    } catch {
      return;
    }
  };

  const handleSelectPreset = (preset: VibePreset) => {
    setActivePresetId(preset.id);
    setContextStack([]);
    setLastIntentReasoning(null);
    setConfig((prev) => ({
      moodFilters: preset.moodFilters,
      targetEnergy: preset.targetEnergy,
      energyTolerance: preset.energyTolerance,
      bpmRange: { min: preset.bpmMin, max: preset.bpmMax },
      arcMode: preset.arcMode,
      cooldownTracks: preset.cooldownTracks,
      guardrails: prev.guardrails ?? DEFAULT_LISTENING_GUARDRAILS,
    }));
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

  const handleNextWithBehavior = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) {
      return;
    }
    const { currentTrack, progressMs } = controller.getState();
    if (currentTrack && progressMs < EARLY_SKIP_THRESHOLD_MS) {
      recordBehaviorSignal(currentTrack, 'skipped_early');
    }
    void controller.next();
  }, [recordBehaviorSignal]);

  const handlePreviousWithBehavior = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) {
      return;
    }
    const { currentTrack, progressMs } = controller.getState();
    if (currentTrack && progressMs > 4000) {
      recordBehaviorSignal(currentTrack, 'replayed');
    }
    void controller.previous();
  }, [recordBehaviorSignal]);

  const previousQueueRef = useRef(playerState.queue);
  const [changedTrackIds, setChangedTrackIds] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    const prev = previousQueueRef.current;
    previousQueueRef.current = playerState.queue;
    if (prev.length === 0 || playerState.queue.length === 0) {
      return;
    }
    const diff = computeQueueDiffIds(prev, playerState.queue);
    if (diff.size === 0 || diff.size === playerState.queue.length) {
      return;
    }
    setChangedTrackIds(diff);
    const timer = setTimeout(() => {
      setChangedTrackIds(new Set());
    }, 2400);
    return () => clearTimeout(timer);
  }, [playerState.queue]);

  const playbackPrefsHydratedRef = useRef(false);
  useEffect(() => {
    if (!playbackPrefsHydratedRef.current) {
      playbackPrefsHydratedRef.current = true;
      return;
    }
    savePlaybackPrefs({
      volume: playerState.volume,
      playbackRate: playerState.playbackRate ?? 1,
      repeatMode: playerState.repeatMode ?? 'off',
      crossfadeProfile: inferCrossfadeProfile(playerState.crossfadeSeconds ?? 0),
    });
  }, [
    playerState.crossfadeSeconds,
    playerState.playbackRate,
    playerState.repeatMode,
    playerState.volume,
  ]);

  const handleMoveQueueItem = useCallback((fromIndex: number, toIndex: number) => {
    const queueLen = controllerRef.current?.getState().queue.length ?? 0;
    controllerRef.current?.moveQueueItem(fromIndex, toIndex);
    setPinnedSlots((prev) =>
      reconcilePinnedSlotsAfterReorder(prev, fromIndex, toIndex, queueLen),
    );
    setSelectedQueueIndex(toIndex);
  }, []);

  const handleBulkRemoveQueueItems = useCallback(
    (indices: number[]) => {
      const removed = controllerRef.current?.bulkRemoveQueueItems(indices) ?? [];
      if (removed.length === 0) {
        return;
      }
      setPinnedSlots((prev) => reconcilePinnedSlotsAfterBulkRemove(prev, new Set(indices)));
      pushToast(`Removed ${removed.length} track(s) from queue`, {
        tone: 'accent',
        actionLabel: 'Undo',
        onAction: () => {
          controllerRef.current?.undoQueueChange();
        },
      });
    },
    [pushToast],
  );

  const handleBulkSaveTracks = useCallback(
    (tracksToSave: Track[]) => {
      if (tracksToSave.length === 0) {
        return;
      }
      let addedCount = 0;
      setSavedPlaylists((prev) => {
        const current = prev[activePlaylistName] ?? [];
        const existingIds = new Set(current.map((t) => t.id));
        const additions = tracksToSave.filter((t) => !existingIds.has(t.id));
        addedCount = additions.length;
        if (additions.length === 0) {
          return prev;
        }
        const next = {
          ...prev,
          [activePlaylistName]: [...additions, ...current],
        };
        try {
          window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          void 0;
        }
        return next;
      });
      if (userEmail) {
        for (const track of tracksToSave) {
          void fetch('/api/playlist', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ track, playlistName: activePlaylistName }),
          }).catch(() => undefined);
        }
      }
      pushToast(
        addedCount > 0
          ? `Saved ${addedCount} track(s) to "${activePlaylistName}"`
          : `All selected tracks are already in "${activePlaylistName}"`,
        { tone: 'cyan' },
      );
    },
    [activePlaylistName, pushToast, userEmail],
  );

  const handleCleanCrateDuplicates = useCallback(() => {
    const current = savedPlaylists[activePlaylistName] ?? [];
    const { cleaned, removedTracks } = deduplicateCrateTracks(current);
    if (removedTracks.length === 0) {
      pushToast('Crate has no duplicate tracks.', { tone: 'cyan' });
      return;
    }
    setSavedPlaylists((prev) => {
      const next = { ...prev, [activePlaylistName]: cleaned };
      try {
        window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        void 0;
      }
      return next;
    });
    if (userEmail) {
      for (const removed of removedTracks) {
        const qs = new URLSearchParams({
          trackId: removed.id,
          playlistName: activePlaylistName,
        });
        void fetch(`/api/playlist?${qs.toString()}`, { method: 'DELETE' }).catch(() => undefined);
      }
    }
    pushToast(
      `Removed ${removedTracks.length} duplicate track(s) from "${activePlaylistName}"`,
      { tone: 'cyan' },
    );
  }, [activePlaylistName, pushToast, savedPlaylists, userEmail]);

  const handleResolveBrokenCrateTracks = useCallback(
    async (brokenIds: string[]) => {
      if (brokenIds.length === 0) {
        return;
      }
      const brokenSet = new Set(brokenIds);
      const current = savedPlaylists[activePlaylistName] ?? [];
      const targets = current.filter((track) => brokenSet.has(track.id)).slice(0, 10);
      let repaired = 0;
      const replacements = new Map<string, string>();

      for (const track of targets) {
        try {
          const res = await fetch('/api/tracks/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sourceId: track.sourceId,
              title: track.title,
              artist: track.artist,
              excludeIds: Array.from(unembeddableIds),
            }),
          });
          if (!res.ok) {
            continue;
          }
          const data = (await res.json()) as { youtubeVideoId?: string | null };
          if (data.youtubeVideoId) {
            replacements.set(track.id, data.youtubeVideoId);
            repaired += 1;
          }
        } catch {
          continue;
        }
      }

      if (repaired === 0) {
        pushToast('No alternative playable YouTube matches found for broken links.', {
          tone: 'accent',
        });
        return;
      }

      const repairedPairs: Array<{ oldId: string; updatedTrack: Track }> = [];
      setSavedPlaylists((prev) => {
        const list = prev[activePlaylistName] ?? [];
        const updated = list.map((track) => {
          const nextYt = replacements.get(track.id);
          if (!nextYt) {
            return track;
          }
          const updatedTrack: Track =
            track.source === 'youtube'
              ? {
                  ...track,
                  id: `youtube:${nextYt}`,
                  sourceId: nextYt,
                  youtubeVideoId: nextYt,
                  embeddable: true,
                }
              : {
                  ...track,
                  youtubeVideoId: nextYt,
                  embeddable: true,
                };
          repairedPairs.push({ oldId: track.id, updatedTrack });
          return updatedTrack;
        });
        const next = { ...prev, [activePlaylistName]: updated };
        try {
          window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(next));
        } catch {
          void 0;
        }
        return next;
      });
      if (userEmail) {
        for (const pair of repairedPairs) {
          const qs = new URLSearchParams({
            trackId: pair.oldId,
            playlistName: activePlaylistName,
          });
          void fetch(`/api/playlist?${qs.toString()}`, { method: 'DELETE' })
            .then(() =>
              fetch('/api/playlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  track: pair.updatedTrack,
                  playlistName: activePlaylistName,
                }),
              }),
            )
            .catch(() => undefined);
        }
      }
      pushToast(`Repaired ${repaired} broken track link(s) in "${activePlaylistName}"`, {
        tone: 'cyan',
      });
    },
    [activePlaylistName, pushToast, savedPlaylists, unembeddableIds, userEmail],
  );

  const handlePlayQueueIndex = useCallback(
    (index: number) => {
      const controller = controllerRef.current;
      if (!controller) {
        return;
      }
      const { queue, currentTrack, progressMs } = controller.getState();
      if (currentTrack && progressMs < EARLY_SKIP_THRESHOLD_MS) {
        recordBehaviorSignal(currentTrack, 'skipped_early');
      }
      const target = queue[index];
      if (!target) {
        return;
      }
      controller.setQueue(queue.filter((_, itemIndex) => itemIndex !== index));
      void controller.playTrack(target.track, { pushCurrentToHistory: true });
    },
    [recordBehaviorSignal],
  );

  const handleRerollQueue = useCallback(() => {
    if (poolTracks.length <= 1) {
      return;
    }
    const shuffled = [...poolTracks];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i]!;
      shuffled[i] = shuffled[j]!;
      shuffled[j] = tmp;
    }
    setPoolTracks(shuffled);
    const controller = controllerRef.current;
    const previousFirstId = controller?.getState().queue[0]?.track.id ?? null;
    const built = buildDynamicQueue({
      candidates: shuffled,
      config,
      currentTrack: controller?.getState().currentTrack ?? null,
      recentHistory: controller?.getState().history ?? [],
      behaviorSignals,
      excludedVideoIds: unembeddableIds,
      blockedArtists: blockedArtistsSet,
      pinnedSlots,
    });
    const nextQueue =
      built.length > 1 && built[0]?.track.id === previousFirstId && !built[0]?.pinned
        ? [...built.slice(1), built[0]!]
        : built;
    controller?.setQueue(nextQueue, { recordUndoReason: 'Re-rolled queue' });
    setSelectedQueueIndex(0);
  }, [behaviorSignals, blockedArtistsSet, config, pinnedSlots, poolTracks, unembeddableIds]);

  const shortcutHandlers = useMemo(
    () => ({
      disabled: hasAnyModalOpen,
      onTogglePlayPause: () => void controllerRef.current?.togglePlayPause(),
      onNextTrack: handleNextWithBehavior,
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
      onFocusCommandBar: () => {
        const input = document.getElementById('ai-intent-input');
        input?.focus();
      },
      onToggleShortcuts: () => setShortcutsOpen((prev) => !prev),
      onToggleSavePlaylist: () => {
        const active =
          controllerRef.current?.getState().currentTrack ??
          controllerRef.current?.getState().queue[selectedQueueIndex]?.track ??
          null;
        if (active) {
          handleToggleSaveTrack(active);
        }
      },
      onToggleMute: () => {
        const controller = controllerRef.current;
        if (!controller) {
          return;
        }
        const currentVolume = controller.getState().volume;
        if (currentVolume > 0.01) {
          lastNonZeroVolumeRef.current = currentVolume;
          void controller.setVolume(0);
        } else {
          void controller.setVolume(lastNonZeroVolumeRef.current || 0.8);
        }
      },
      onUndoQueue: handleUndoQueueChange,
      onRemoveSelected: () => {
        handleRemoveQueueItem(selectedQueueIndex);
      },
      onTogglePinSelected: () => {
        const item = controllerRef.current?.getState().queue[selectedQueueIndex];
        if (item) {
          handleTogglePinTrack(item.track.id, selectedQueueIndex);
        }
      },
      onCycleRepeat: () => {
        controllerRef.current?.cycleRepeatMode();
      },
      onDropCue: () => {
        const st = controllerRef.current?.getState();
        if (st?.currentTrack) {
          handleAddCue(st.progressMs, `Cue ${(cuesByTrack[st.currentTrack.id]?.length ?? 0) + 1}`);
        }
      },
      onToggleZenMode: () => {
        setZenModeOpen((prev) => !prev);
      },
    }),
    [
      cuesByTrack,
      handleAddCue,
      handleMoveQueueItem,
      handleNextWithBehavior,
      handleRemoveQueueItem,
      handleRerollQueue,
      handleTogglePinTrack,
      handleToggleSaveTrack,
      handleUndoQueueChange,
      hasAnyModalOpen,
      selectedQueueIndex,
      setShortcutsOpen,
      setZenModeOpen,
    ],
  );

  usePlaybackShortcuts(shortcutHandlers);

  const mediaSessionBinding = useMemo(
    () => ({
      currentTrack: playerState.currentTrack,
      isPlaying: playerState.isPlaying,
      progressMs: playerState.progressMs,
      durationMs: playerState.durationMs,
      playbackRate: playerState.playbackRate ?? 1,
      onPlay: () => void controllerRef.current?.resumePlayback(),
      onPause: () => void controllerRef.current?.pausePlayback(),
      onNext: handleNextWithBehavior,
      onPrevious: handlePreviousWithBehavior,
      onSeekTo: (positionMs: number) => void controllerRef.current?.seek(positionMs),
    }),
    [
      handleNextWithBehavior,
      handlePreviousWithBehavior,
      playerState.currentTrack,
      playerState.durationMs,
      playerState.isPlaying,
      playerState.playbackRate,
      playerState.progressMs,
    ],
  );
  useMediaSession(mediaSessionBinding);

  const handleRestoreBackup = useCallback((payload: EiSyncBackupPayload) => {
    if (Object.keys(payload.playlists).length > 0) {
      setSavedPlaylists((prev) => {
        const merged = { ...prev, ...payload.playlists };
        try {
          window.localStorage.setItem(PLAYLIST_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          void 0;
        }
        return merged;
      });
    }
    if (payload.presets.length > 0) {
      setPresets((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const additions = payload.presets.filter((item) => !existingIds.has(item.id));
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
    }
    if (payload.blockedArtists.length > 0) {
      setBlockedArtists((prev) => {
        const lower = new Set(prev.map((item) => item.toLowerCase()));
        const next = [...prev];
        for (const artist of payload.blockedArtists) {
          if (!lower.has(artist.toLowerCase())) {
            lower.add(artist.toLowerCase());
            next.push(artist);
          }
        }
        try {
          window.localStorage.setItem(BLOCKED_ARTISTS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          void 0;
        }
        return next;
      });
    }
  }, []);

  const handleDisconnectSpotify = async () => {
    await fetch('/api/spotify/token', { method: 'DELETE' });
    controllerRef.current?.setProviderStatus('spotify', 'disconnected');
  };

  const likedTrackIds = useMemo(
    () =>
      new Set(
        behaviorSignals.filter((item) => item.kind === 'liked').map((item) => item.trackId),
      ),
    [behaviorSignals],
  );

  const dislikedTrackIds = useMemo(
    () =>
      new Set(
        behaviorSignals.filter((item) => item.kind === 'disliked').map((item) => item.trackId),
      ),
    [behaviorSignals],
  );

  const activeTourStepId = tourOpen ? DECK_TOUR_STEPS[tourStepIndex]?.id ?? null : null;

  const commandActions = useMemo<CommandPaletteAction[]>(() => {
    const base: CommandPaletteAction[] = [
      {
        id: 'cmd-play-pause',
        group: 'Action',
        label: playerState.isPlaying ? 'Pause Playback' : 'Resume Playback',
        hint: 'Space',
        run: () => void controllerRef.current?.togglePlayPause(),
      },
      {
        id: 'cmd-reroll',
        group: 'Action',
        label: 'Re-roll Queue',
        hint: 'R',
        run: handleRerollQueue,
      },
      {
        id: 'cmd-zen',
        group: 'Action',
        label: zenModeOpen ? 'Exit Zen Mode' : 'Open Zen Theater Mode',
        hint: 'Z',
        run: () => setZenModeOpen((prev) => !prev),
      },
      {
        id: 'cmd-radio',
        group: 'Action',
        label: radioAutoplay ? 'Disable Radio Autoplay' : 'Enable Radio Autoplay',
        run: () => {
          const next = !radioAutoplay;
          setRadioAutoplay(next);
          controllerRef.current?.setRadioAutoplay(next);
          pushToast(`Radio Autoplay ${next ? 'ON' : 'OFF'}`);
        },
      },
      {
        id: 'cmd-sleep-30',
        group: 'Action',
        label: 'Start 30m Sleep Timer',
        run: () => {
          handleStartSleepMinutes(30);
          pushToast('Sleep Timer set for 30 minutes');
        },
      },
      {
        id: 'cmd-insights',
        group: 'Action',
        label: 'Open Session Insights & Backup',
        run: () => {
          setActiveSideTab('insights');
          setMobileTab('sources');
        },
      },
      {
        id: 'cmd-mixtapes',
        group: 'Action',
        label: 'Manage My Published Mixtapes',
        run: () => setMixtapesDrawerOpen(true),
      },
      {
        id: 'cmd-clean-crate',
        group: 'Action',
        label: `Clean Duplicates in "${activePlaylistName}"`,
        run: handleCleanCrateDuplicates,
      },
      ...(userEmail
        ? [
            {
              id: 'cmd-account-settings',
              group: 'Action' as const,
              label: 'Open Account & Data Privacy Hub',
              run: () => setAccountSettingsOpen(true),
            },
          ]
        : []),
    ];

    const toneActions: CommandPaletteAction[] = DJ_TONE_PROFILES.map((profile) => ({
      id: `tone-${profile.id}`,
      group: 'Tone',
      label: `Apply ${profile.label}`,
      hint: profile.subtitle,
      run: () => {
        setActivePresetId(null);
        setLastIntentReasoning(`DJ Tone: ${profile.label} (${profile.subtitle})`);
        setConfig((prev) => applyDjToneProfile(prev, profile));
        controllerRef.current?.setCrossfadeSeconds(profile.crossfadeSeconds);
        pushToast(`Switched DJ Tone to ${profile.label}`);
      },
    }));

    const playlistActions: CommandPaletteAction[] = playlistNames.map((name) => ({
      id: `pl-${name}`,
      group: 'Playlist',
      label: `Switch to "${name}"`,
      hint: `${savedPlaylists[name]?.length ?? 0} tracks`,
      run: () => {
        setActivePlaylistName(name);
        setActiveSideTab('playlist');
        setMobileTab('sources');
      },
    }));

    const trackActions: CommandPaletteAction[] = poolTracks.slice(0, 24).map((track) => ({
      id: `trk-${track.id}`,
      group: 'Track',
      label: `${track.title} — ${track.artist}`,
      hint: track.bpm ? `${Math.round(track.bpm)} BPM` : undefined,
      run: () => void controllerRef.current?.playTrack(track),
    }));

    return [...base, ...toneActions, ...playlistActions, ...trackActions];
  }, [
    activePlaylistName,
    handleCleanCrateDuplicates,
    handleRerollQueue,
    handleStartSleepMinutes,
    playerState.isPlaying,
    playlistNames,
    poolTracks,
    pushToast,
    radioAutoplay,
    savedPlaylists,
    setAccountSettingsOpen,
    setMixtapesDrawerOpen,
    setZenModeOpen,
    userEmail,
    zenModeOpen,
  ]);

  return (
    <div
      data-studio-accent={themePrefs.accent}
      data-deck-density={themePrefs.density}
      className="relative flex min-h-dvh w-full min-w-0 flex-col overflow-x-clip bg-transparent text-text"
    >
      <DeckLiveAnnouncer
        currentTrack={playerState.currentTrack}
        isPlaying={playerState.isPlaying}
        latestToastMessage={toasts[toasts.length - 1]?.message ?? null}
      />
      <SonicFiligree
        side="left"
        className="pointer-events-none fixed -left-16 top-20 z-0 hidden h-80 w-52 opacity-65 xl:block"
      />
      <SonicFiligree
        side="right"
        className="pointer-events-none fixed -right-16 top-28 z-0 hidden h-80 w-52 opacity-65 xl:block"
      />
      <div className="relative z-10 mx-auto flex w-full max-w-7xl min-w-0 flex-1 flex-col gap-4 px-3.5 pt-3.5 pb-48 sm:gap-5 sm:px-6 sm:pt-5 sm:pb-40">
        <TopBar
          userEmail={userEmail}
          providerStatus={playerState.providerStatus}
          onDisconnectSpotify={handleDisconnectSpotify}
          onOpenTour={() => {
            setTourStepIndex(0);
            setTourOpenOverride(true);
          }}
          onOpenZenMode={() => setZenModeOpen(true)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenAccountSettings={userEmail ? () => setAccountSettingsOpen(true) : undefined}
        />

        <OfflineStatusBanner
          isOffline={isOffline}
          onRetryConnection={() => {
            if (typeof navigator !== 'undefined' && navigator.onLine) {
              pushToast('Network connection restored.', { tone: 'cyan' });
            } else {
              pushToast('Still offline — waiting for network.', { tone: 'accent' });
            }
          }}
        />

        {userEmail && !guestMigrationDismissed && guestCounts.trackCount > 0 ? (
          <GuestMigrationBanner
            localCrateCount={guestCounts.crateCount}
            localTrackCount={guestCounts.trackCount}
            migrating={guestMigrating}
            onMigrate={handleMigrateGuestData}
            onDismiss={() => setGuestMigrationDismissed(true)}
          />
        ) : null}

        <AccountSettingsModal
          open={accountSettingsOpen}
          userEmail={userEmail}
          spotifyReady={playerState.providerStatus.spotify === 'ready'}
          onClose={() => setAccountSettingsOpen(false)}
          onClearHistory={handleClearHistory}
          onDisconnectSpotify={handleDisconnectSpotify}
          onNotify={(message) => pushToast(message, { tone: 'cyan' })}
        />

        <MyMixtapesDrawer
          open={mixtapesDrawerOpen}
          userEmail={userEmail}
          onClose={() => setMixtapesDrawerOpen(false)}
          onNotify={(message) => pushToast(message, { tone: 'cyan' })}
        />

        <SpotlightTour
          open={tourOpen}
          stepIndex={tourStepIndex}
          onStepChange={handleTourStepChange}
          onClose={handleCloseTour}
        />

        <ShortcutOverlay open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />

        <CommandPalette
          open={commandPaletteOpen}
          actions={commandActions}
          onClose={() => setCommandPaletteOpen(false)}
        />

        <ToastStack toasts={toasts} onDismiss={dismissToast} />

        <ZenModeOverlay
          open={zenModeOpen}
          currentTrack={playerState.currentTrack}
          isPlaying={playerState.isPlaying}
          progressMs={playerState.progressMs}
          durationMs={playerState.durationMs}
          onTogglePlayPause={() => void controllerRef.current?.togglePlayPause()}
          onNext={handleNextWithBehavior}
          onPrevious={handlePreviousWithBehavior}
          onSeek={(ms) => void controllerRef.current?.seek(ms)}
          onClose={() => setZenModeOpen(false)}
        />

        <AiCommandBar
          behaviorSignals={behaviorSignals}
          contextStack={contextStack}
          sessionContext={{
            moods: config.moodFilters,
            targetEnergy: config.targetEnergy,
            bpmFloor: config.bpmRange.min,
            bpmCeiling: config.bpmRange.max,
            arcMode: config.arcMode,
            currentTrackTitle: playerState.currentTrack?.title,
            currentTrackArtist: playerState.currentTrack?.artist,
          }}
          presets={presets}
          activePresetId={activePresetId}
          lastIntentReasoning={lastIntentReasoning}
          lastIntentProvider={lastIntentProvider}
          highlighted={activeTourStepId === 'ai-command'}
          onApplyIntent={handleApplyIntent}
          onSelectPreset={handleSelectPreset}
          onClearContextStack={() => {
            setContextStack([]);
            setLastIntentReasoning(null);
          }}
          onCopyShareUrl={async (promptValue) => {
            const qs = encodeVibeSearchParams(config, promptValue, contextStack);
            const url = `${window.location.origin}/deck?${qs}`;
            await navigator.clipboard?.writeText(url).catch(() => undefined);
          }}
        />

        <SessionStatusStrip
          config={config}
          crossfadeSeconds={playerState.crossfadeSeconds ?? 0}
          savedCount={savedPlaylist.length}
          activeTab={activeSideTab}
          sleepState={sleepState}
          radioAutoplay={radioAutoplay}
          onCancelSleepTimer={handleCancelSleepTimer}
          onToggleRadioAutoplay={() => {
            const next = !radioAutoplay;
            setRadioAutoplay(next);
            controllerRef.current?.setRadioAutoplay(next);
          }}
          onJumpToTab={(tab) => {
            setActiveSideTab(tab);
            setMobileTab('sources');
          }}
        />

        <main className="grid w-full min-w-0 flex-1 gap-4 lg:grid-cols-12">
          <div className={`${mobileTab === 'queue' ? 'block' : 'hidden'} min-w-0 lg:col-span-7 lg:block`}>
            <LiveQueuePanel
              queue={playerState.queue}
              arcMode={config.arcMode}
              currentTrack={playerState.currentTrack}
              isPlaying={playerState.isPlaying}
              history={playerState.history}
              historyJournal={historyJournal}
              selectedIndex={selectedQueueIndex}
              highlighted={activeTourStepId === 'explainable-queue'}
              likedTrackIds={likedTrackIds}
              dislikedTrackIds={dislikedTrackIds}
              savedPlaylistIds={savedPlaylistIds}
              pinnedTrackIds={pinnedTrackIds}
              changedTrackIds={changedTrackIds}
              canUndoQueue={playerState.canUndoQueue ?? false}
              lastUndoReason={playerState.lastUndoReason ?? null}
              onSelectIndex={setSelectedQueueIndex}
              onPlayQueueIndex={handlePlayQueueIndex}
              onMoveItem={handleMoveQueueItem}
              onRerollQueue={handleRerollQueue}
              onTogglePinTrack={handleTogglePinTrack}
              onRemoveQueueItem={handleRemoveQueueItem}
              onBulkRemoveQueueItems={handleBulkRemoveQueueItems}
              onBulkSaveTracks={handleBulkSaveTracks}
              onUndoQueueChange={handleUndoQueueChange}
              onSignalTrack={recordBehaviorSignal}
              onToggleSaveTrack={handleToggleSaveTrack}
              onReplayHistory={(track) => void controllerRef.current?.replayFromHistory(track)}
              onPlayNextHistory={(track) => controllerRef.current?.playNext(track)}
              onMoreLikeThis={(track) => void handleMoreLikeThis(track)}
              onBlockArtist={handleBlockArtist}
              onOpenZenMode={() => setZenModeOpen(true)}
            />
          </div>

          <div className={`${mobileTab === 'sources' ? 'block' : 'hidden'} min-w-0 lg:col-span-5 lg:block`}>
            <SourcesTuningPanel
              poolTracks={poolTracks}
              savedPlaylist={savedPlaylist}
              savedPlaylistsMap={savedPlaylists}
              playlistNames={playlistNames}
              activePlaylistName={activePlaylistName}
              currentTrack={playerState.currentTrack}
              progressMs={playerState.progressMs}
              activeTrackCues={activeTrackCues}
              onAddCue={handleAddCue}
              onJumpCue={(ms) => void controllerRef.current?.seek(ms)}
              onDeleteCue={handleDeleteCue}
              history={playerState.history}
              journalTimestampsMs={journalTimestampsMs}
              behaviorSignals={behaviorSignals}
              config={config}
              crossfadeSeconds={playerState.crossfadeSeconds ?? 0}
              presets={presets}
              activePresetId={activePresetId}
              isAuthenticated={Boolean(userEmail)}
              highlighted={activeTourStepId === 'sources-tuning'}
              activeTab={activeSideTab}
              onTabChange={setActiveSideTab}
              onSelectPlaylist={setActivePlaylistName}
              onCreatePlaylist={handleCreatePlaylist}
              onRenamePlaylist={handleRenamePlaylist}
              onDeletePlaylist={handleDeletePlaylist}
              onDuplicatePlaylist={handleDuplicatePlaylist}
              onShareMixtape={handleShareMixtape}
              onOpenMyMixtapes={() => setMixtapesDrawerOpen(true)}
              onCleanDuplicates={handleCleanCrateDuplicates}
              onResolveBrokenLinks={handleResolveBrokenCrateTracks}
              unembeddableIds={unembeddableIds}
              blockedArtists={blockedArtists}
              onUnblockArtist={handleUnblockArtist}
              themePrefs={themePrefs}
              onThemePrefsChange={handleThemePrefsChange}
              onRestoreBackup={handleRestoreBackup}
              onPlayTrack={(track) => void controllerRef.current?.playTrack(track)}
              onPlayNext={(track) => controllerRef.current?.playNext(track)}
              onAddToQueue={(track) => controllerRef.current?.addToQueue(track)}
              onAddTracksToPool={handleAddTracksToPool}
              onUpdateTrackMeta={handleUpdateTrackMeta}
              onConfigChange={handleConfigChange}
              onCrossfadeChange={(seconds) => controllerRef.current?.setCrossfadeSeconds(seconds)}
              onApplyToneProfile={(profile) => {
                setActivePresetId(null);
                setLastIntentReasoning(`DJ Tone: ${profile.label} (${profile.subtitle})`);
                setConfig((prev) => applyDjToneProfile(prev, profile));
                controllerRef.current?.setCrossfadeSeconds(profile.crossfadeSeconds);
              }}
              onSelectPreset={handleSelectPreset}
              onSavePreset={handleSavePreset}
              onToggleSaveTrack={handleToggleSaveTrack}
              onLoadSavedPlaylist={() => {
                if (savedPlaylist.length === 0) {
                  return;
                }
                setPoolTracks((prev) => {
                  const seen = new Set(savedPlaylist.map((item) => item.id));
                  const rest = prev.filter((item) => !seen.has(item.id));
                  return [...savedPlaylist, ...rest];
                });
                void controllerRef.current?.playTrack(savedPlaylist[0]!);
              }}
            />
          </div>
        </main>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col bg-deck/95 shadow-[0_-16px_48px_rgba(0,0,0,0.72)] backdrop-blur-xl">
        <nav
          aria-label="Mobile Console Tabs"
          className="grid grid-cols-4 border-t border-border bg-control lg:hidden"
        >
          <button
            type="button"
            aria-pressed={mobileTab === 'queue'}
            onClick={() => setMobileTab('queue')}
            className={`min-h-11 cursor-pointer border-r border-border font-mono text-[11px] uppercase transition-colors ${
              mobileTab === 'queue'
                ? 'bg-deck font-semibold text-accent'
                : 'text-muted hover:text-text'
            }`}
          >
            Queue ({playerState.queue.length})
          </button>
          <button
            type="button"
            aria-pressed={mobileTab === 'sources' && activeSideTab === 'playlist'}
            onClick={() => {
              setActiveSideTab('playlist');
              setMobileTab('sources');
            }}
            className={`min-h-11 cursor-pointer border-r border-border font-mono text-[11px] uppercase transition-colors ${
              mobileTab === 'sources' && activeSideTab === 'playlist'
                ? 'bg-deck font-semibold text-cyan'
                : 'text-muted hover:text-text'
            }`}
          >
            Crate ({savedPlaylist.length})
          </button>
          <button
            type="button"
            aria-pressed={mobileTab === 'sources' && activeSideTab === 'tuning'}
            onClick={() => {
              setActiveSideTab('tuning');
              setMobileTab('sources');
            }}
            className={`min-h-11 cursor-pointer border-r border-border font-mono text-[11px] uppercase transition-colors ${
              mobileTab === 'sources' && activeSideTab === 'tuning'
                ? 'bg-deck font-semibold text-accent'
                : 'text-muted hover:text-text'
            }`}
          >
            Mood
          </button>
          <button
            type="button"
            aria-pressed={mobileTab === 'sources' && activeSideTab === 'insights'}
            onClick={() => {
              setActiveSideTab('insights');
              setMobileTab('sources');
            }}
            className={`min-h-11 cursor-pointer font-mono text-[11px] uppercase transition-colors ${
              mobileTab === 'sources' && activeSideTab === 'insights'
                ? 'bg-deck font-semibold text-cyan'
                : 'text-muted hover:text-text'
            }`}
          >
            Insights
          </button>
        </nav>

        <TransportBar
          state={playerState}
          youtubeContainerRef={youtubeContainerRef}
          highlighted={activeTourStepId === 'transport-deck'}
          isCurrentSaved={
            playerState.currentTrack ? savedPlaylistIds.has(playerState.currentTrack.id) : false
          }
          sleepState={sleepState}
          cuePoints={activeTrackCues}
          diagnostics={diagnosticsSnapshot}
          isOffline={isOffline}
          onTogglePlayPause={() => void controllerRef.current?.togglePlayPause()}
          onNext={handleNextWithBehavior}
          onPrevious={handlePreviousWithBehavior}
          onSeek={(positionMs) => void controllerRef.current?.seek(positionMs)}
          onVolumeChange={(volume) => void controllerRef.current?.setVolume(volume)}
          onUnmuteAndResume={() => void controllerRef.current?.unmuteAndResume()}
          onSkipToNextYouTube={() => void controllerRef.current?.skipToNextYouTube()}
          onStartSleepMinutes={handleStartSleepMinutes}
          onSetSleepEndOfTrack={handleSetSleepEndOfTrack}
          onCancelSleepTimer={handleCancelSleepTimer}
          onCycleRepeatMode={() => controllerRef.current?.cycleRepeatMode()}
          onPlaybackRateChange={(rate) => void controllerRef.current?.setPlaybackRate(rate)}
          onCrossfadeProfileChange={(profile) => {
            controllerRef.current?.setCrossfadeSeconds(getCrossfadeSeconds(profile));
            pushToast(`Crossfade profile set to ${profile}`, { tone: 'cyan' });
          }}
          onSetLoopStart={(ms) => controllerRef.current?.setLoopStart(ms)}
          onSetLoopEnd={(ms) => controllerRef.current?.setLoopEnd(ms)}
          onClearLoop={() => controllerRef.current?.clearLoop()}
          onToggleSaveCurrent={() => {
            if (playerState.currentTrack) {
              handleToggleSaveTrack(playerState.currentTrack);
            }
          }}
        />
      </div>
    </div>
  );
}
