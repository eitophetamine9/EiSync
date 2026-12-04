import { NextResponse, type NextRequest } from 'next/server';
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

function mapPresetRow(row: PresetRow): VibePreset {
  return {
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
  };
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ presets: [] });
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('vibe_presets')
    .select(
      'id, name, mood_filters, target_energy, energy_tolerance, bpm_min, bpm_max, arc_mode, cooldown_tracks, is_default',
    )
    .order('created_at', { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    presets: ((data ?? []) as PresetRow[]).map(mapPresetRow),
  });
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = (await request.json()) as Partial<VibePreset>;
  const name = typeof body.name === 'string' ? body.name.trim() : '';

  if (!name || name.length > 80) {
    return NextResponse.json({ error: 'Preset name must be 1–80 characters' }, { status: 400 });
  }

  const targetEnergy =
    typeof body.targetEnergy === 'number' ? Math.min(1, Math.max(0, body.targetEnergy)) : 0.5;
  const energyTolerance =
    typeof body.energyTolerance === 'number'
      ? Math.min(0.5, Math.max(0.05, body.energyTolerance))
      : 0.15;
  const bpmMin = typeof body.bpmMin === 'number' ? Math.min(300, Math.max(30, body.bpmMin)) : 60;
  const bpmMax =
    typeof body.bpmMax === 'number' ? Math.min(300, Math.max(bpmMin, body.bpmMax)) : 180;
  const arcMode: ArcMode =
    body.arcMode === 'ramp_up' || body.arcMode === 'wind_down' ? body.arcMode : 'steady';
  const cooldownTracks =
    typeof body.cooldownTracks === 'number'
      ? Math.min(20, Math.max(0, Math.round(body.cooldownTracks)))
      : 3;

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('vibe_presets')
    .insert({
      user_id: user.id,
      name,
      mood_filters: Array.isArray(body.moodFilters) ? body.moodFilters : [],
      target_energy: targetEnergy,
      energy_tolerance: energyTolerance,
      bpm_min: bpmMin,
      bpm_max: bpmMax,
      arc_mode: arcMode,
      cooldown_tracks: cooldownTracks,
      is_default: Boolean(body.isDefault),
    })
    .select(
      'id, name, mood_filters, target_energy, energy_tolerance, bpm_min, bpm_max, arc_mode, cooldown_tracks, is_default',
    )
    .single();

  if (error || !data) {
    return NextResponse.json({ error: error?.message ?? 'Failed to save preset' }, { status: 500 });
  }

  return NextResponse.json({ preset: mapPresetRow(data as PresetRow) }, { status: 201 });
}
