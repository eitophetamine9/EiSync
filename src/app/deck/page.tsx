import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { ConsoleShell } from '@/components/console/ConsoleShell';
import { getCurrentUser } from '@/lib/auth/session';
import { SPOTIFY_TOKEN_COOKIE, decryptSpotifySession } from '@/lib/auth/spotifyCookies';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import { buildCanonicalTrackId } from '@/lib/providers/types';
import type { ArcMode, VibePreset } from '@/types/queue';
import type { Track } from '@/types/track';

interface PresetRow {
  id: string;
  name: string;
  mood_filters: string[] | null;
  target_energy: number;
  energy_tolerance: number;
  bpm_min: number;
  bpm_max: number;
  arc_mode: ArcMode;
  cooldown_tracks: number;
  is_default: boolean;
}

interface LibraryTrackRow {
  source: 'spotify' | 'youtube';
  source_id: string;
  youtube_video_id: string | null;
  title: string;
  artist: string;
  duration_ms: number;
  artwork_url: string | null;
  isrc: string | null;
  default_moods: string[] | null;
  default_energy: number | null;
  default_bpm: number | null;
  user_moods: string[] | null;
  energy_override: number | null;
  bpm_override: number | null;
}

async function ConsoleLoader() {
  const user = await getCurrentUser();
  const cookieStore = await cookies();
  const spotifyCookie = cookieStore.get(SPOTIFY_TOKEN_COOKIE)?.value;
  const spotifyConnected = Boolean(spotifyCookie && decryptSpotifySession(spotifyCookie));

  let initialPresets: VibePreset[] = [];
  let initialTracks: Track[] = [];

  if (user && isDatabaseConfigured()) {
    try {
      const presetRows = await queryDb<PresetRow>(
        `SELECT id, name, mood_filters, target_energy, energy_tolerance,
                bpm_min, bpm_max, arc_mode, cooldown_tracks, is_default
         FROM public.vibe_presets
         WHERE user_id = $1
         ORDER BY created_at ASC`,
        [user.id],
      );

      initialPresets = presetRows.map((row) => ({
        id: row.id,
        name: row.name,
        moodFilters: row.mood_filters ?? [],
        targetEnergy: row.target_energy,
        energyTolerance: row.energy_tolerance,
        bpmMin: row.bpm_min,
        bpmMax: row.bpm_max,
        arcMode: row.arc_mode,
        cooldownTracks: row.cooldown_tracks,
        isDefault: row.is_default,
      }));

      const libraryRows = await queryDb<LibraryTrackRow>(
        `SELECT tc.source, tc.source_id, tc.youtube_video_id, tc.title, tc.artist,
                tc.duration_ms, tc.artwork_url, tc.isrc,
                tc.mood_tags AS default_moods, tc.energy AS default_energy, tc.bpm AS default_bpm,
                utt.mood_tags AS user_moods, utt.energy_override, utt.bpm_override
         FROM public.user_library_tracks ult
         JOIN public.tracks_cache tc ON tc.id = ult.track_id
         LEFT JOIN public.user_track_tags utt
           ON utt.track_id = tc.id AND utt.user_id = ult.user_id
         WHERE ult.user_id = $1
         ORDER BY ult.added_at DESC
         LIMIT 50`,
        [user.id],
      );

      initialTracks = libraryRows.map((row) => ({
        id: buildCanonicalTrackId(row.source, row.source_id),
        title: row.title,
        artist: row.artist,
        durationMs: row.duration_ms,
        artworkUrl: row.artwork_url,
        source: row.source,
        sourceId: row.source_id,
        youtubeVideoId: row.youtube_video_id,
        isrc: row.isrc,
        moodTags: row.user_moods ?? row.default_moods ?? [],
        energy: row.energy_override ?? row.default_energy,
        bpm: row.bpm_override ?? row.default_bpm,
      }));
    } catch {
      initialPresets = [];
      initialTracks = [];
    }
  }

  return (
    <ConsoleShell
      userEmail={user?.email ?? null}
      initialSpotifyConnected={spotifyConnected}
      initialPresets={initialPresets}
      initialTracks={initialTracks}
    />
  );
}

function ConsoleSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
      <div className="h-14 rounded-[2px] border border-border bg-deck" />
      <div className="h-14 rounded-[2px] border border-border bg-deck" />
      <div className="grid flex-1 gap-4 lg:grid-cols-12">
        <div className="h-96 rounded-[2px] border border-border bg-deck lg:col-span-4" />
        <div className="h-96 rounded-[2px] border border-border bg-deck lg:col-span-4" />
        <div className="h-96 rounded-[2px] border border-border bg-deck lg:col-span-4" />
      </div>
    </div>
  );
}

export default function DeckPage() {
  return (
    <Suspense fallback={<ConsoleSkeleton />}>
      <ConsoleLoader />
    </Suspense>
  );
}
