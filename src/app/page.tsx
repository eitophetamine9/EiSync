import { Suspense } from 'react';
import { cookies } from 'next/headers';
import { ConsoleShell } from '@/components/console/ConsoleShell';
import { SPOTIFY_TOKEN_COOKIE, decryptSpotifySession } from '@/lib/auth/spotifyCookies';
import { createSupabaseServerClient, getAuthenticatedUser } from '@/lib/supabase/server';
import type { ArcMode, VibePreset } from '@/types/queue';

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

async function ConsoleLoader() {
  const user = await getAuthenticatedUser();
  const cookieStore = await cookies();
  const spotifyCookie = cookieStore.get(SPOTIFY_TOKEN_COOKIE)?.value;
  const spotifyConnected = Boolean(spotifyCookie && decryptSpotifySession(spotifyCookie));

  let initialPresets: VibePreset[] = [];

  if (user) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase
        .from('vibe_presets')
        .select(
          'id, name, mood_filters, target_energy, energy_tolerance, bpm_min, bpm_max, arc_mode, cooldown_tracks, is_default',
        )
        .order('created_at', { ascending: true });

      if (data) {
        initialPresets = (data as PresetRow[]).map((row) => ({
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
      }
    } catch {
      initialPresets = [];
    }
  }

  return (
    <ConsoleShell
      userEmail={user?.email ?? null}
      initialSpotifyConnected={spotifyConnected}
      initialPresets={initialPresets}
      initialTracks={[]}
    />
  );
}

function ConsoleSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
      <div className="h-14 rounded-lg border border-border bg-deck" />
      <div className="grid flex-1 gap-5 lg:grid-cols-12">
        <div className="h-96 rounded-lg border border-border bg-deck lg:col-span-4" />
        <div className="h-96 rounded-lg border border-border bg-deck lg:col-span-4" />
        <div className="h-96 rounded-lg border border-border bg-deck lg:col-span-4" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<ConsoleSkeleton />}>
      <ConsoleLoader />
    </Suspense>
  );
}
