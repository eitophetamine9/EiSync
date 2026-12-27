'use client';

import { memo, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Ban,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Minus,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { RangeSlider } from '@/components/ui/RangeSlider';
import { DJ_TONE_PROFILES, type DjToneProfile } from '@/lib/djToneProfiles';
import { estimateBpmFromTimestamps } from '@/lib/tapBpmEstimator';
import {
  DEFAULT_LISTENING_GUARDRAILS,
  type ArcMode,
  type ListeningGuardrails,
  type QueueConfig,
  type VibePreset,
} from '@/types/queue';

interface MoodArcDeckProps {
  config: QueueConfig;
  crossfadeSeconds: number;
  presets: VibePreset[];
  activePresetId: string | null;
  isAuthenticated: boolean;
  onConfigChange: (next: QueueConfig) => void;
  onCrossfadeChange: (seconds: number) => void;
  onApplyToneProfile?: (profile: DjToneProfile) => void;
  onSelectPreset: (preset: VibePreset) => void;
  onSavePreset: (name: string) => Promise<void>;
  blockedArtists?: string[];
  onUnblockArtist?: (artist: string) => void;
}

const SIMPLIFIED_MOODS = ['Chill', 'Late-Night', 'Focus', 'Upbeat'] as const;

const ARC_MODES: Array<{
  id: ArcMode;
  label: string;
  hint: string;
  Icon: typeof Minus;
}> = [
  { id: 'steady', label: 'Steady', hint: 'Locked band', Icon: Minus },
  { id: 'ramp_up', label: 'Ramp Up', hint: 'Build curve', Icon: TrendingUp },
  { id: 'wind_down', label: 'Wind Down', hint: 'Ease off', Icon: TrendingDown },
];

function MoodArcDeckComponent({
  config,
  crossfadeSeconds,
  presets,
  activePresetId,
  isAuthenticated,
  onConfigChange,
  onCrossfadeChange,
  onApplyToneProfile,
  onSelectPreset,
  onSavePreset,
  blockedArtists = [],
  onUnblockArtist,
}: MoodArcDeckProps) {
  const [fineTuneOpen, setFineTuneOpen] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastTapBpm, setLastTapBpm] = useState<number | null>(null);
  const tapTimestampsRef = useRef<number[]>([]);
  const tapResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (tapResetTimerRef.current) {
        clearTimeout(tapResetTimerRef.current);
      }
    };
  }, []);

  const handleTapTempo = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((ts) => now - ts <= 2500);
    const next = [...recent, now].slice(-8);
    tapTimestampsRef.current = next;
    if (tapResetTimerRef.current) {
      clearTimeout(tapResetTimerRef.current);
    }
    tapResetTimerRef.current = setTimeout(() => {
      setLastTapBpm(null);
      tapTimestampsRef.current = [];
    }, 6000);
    const estimate = estimateBpmFromTimestamps(next);
    if (estimate) {
      setLastTapBpm(estimate.bpm);
      const safeMin = Math.max(50, Math.min(180, estimate.bpmMin));
      const safeMax = Math.max(safeMin, Math.min(200, estimate.bpmMax));
      onConfigChange({
        ...config,
        bpmRange: { min: safeMin, max: safeMax },
      });
    }
  };

  const guardrails: ListeningGuardrails = config.guardrails ?? DEFAULT_LISTENING_GUARDRAILS;
  const updateGuardrails = (patch: Partial<ListeningGuardrails>) => {
    onConfigChange({
      ...config,
      guardrails: { ...guardrails, ...patch },
    });
  };
  const toggleMood = (mood: string) => {
    const exists = config.moodFilters.includes(mood);
    const nextMoods = exists
      ? config.moodFilters.filter((item) => item !== mood)
      : [...config.moodFilters, mood];
    onConfigChange({ ...config, moodFilters: nextMoods });
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = presetName.trim();
    if (!trimmed || saving) {
      return;
    }
    setSaving(true);
    try {
      await onSavePreset(trimmed);
      setPresetName('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-border pb-2.5 font-mono text-[11px] tabular-nums text-muted">
        <span>TELEMETRY</span>
        <span className="text-cyan">
          E:{config.targetEnergy.toFixed(2)} · {config.bpmRange.min}–{config.bpmRange.max} BPM
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[11px] text-muted uppercase">DJ Tone Character</span>
        <div className="grid grid-cols-2 gap-1.5">
          {DJ_TONE_PROFILES.map((profile) => {
            const selected =
              Math.abs(config.targetEnergy - profile.targetEnergy) <= 0.04 &&
              config.arcMode === profile.arcMode;
            return (
              <button
                key={profile.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onApplyToneProfile?.(profile)}
                className={`flex min-h-12 cursor-pointer flex-col items-start justify-center rounded-[2px] border px-3 py-2 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
                  selected
                    ? 'rim-orange border-accent bg-accent/20 text-text'
                    : 'border-border bg-control text-muted hover:border-cyan hover:text-text'
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2 text-xs font-semibold text-text">
                  <span>{profile.label}</span>
                  {selected ? (
                    <span className="rounded-[2px] bg-accent px-1.5 py-0.5 font-mono text-[9px] font-semibold text-on-accent uppercase">
                      Active
                    </span>
                  ) : null}
                </span>
                <span className="text-[10px] text-muted">{profile.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[11px] text-muted uppercase">Mood Matrix</span>
        <div className="grid grid-cols-2 gap-1.5">
          {SIMPLIFIED_MOODS.map((mood) => {
            const selected = config.moodFilters.includes(mood);
            return (
              <button
                key={mood}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleMood(mood)}
                className={`flex min-h-10 cursor-pointer items-center justify-between rounded-[2px] border px-3 py-1.5 text-left text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
                  selected
                    ? 'border-cyan bg-cyan/20 text-cyan font-semibold'
                    : 'border-border bg-control text-muted hover:text-text'
                }`}
              >
                <span>{mood}</span>
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    selected ? 'bg-cyan shadow-[0_0_8px_rgba(77,201,230,0.85)]' : 'bg-border'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-mono text-[11px] text-muted uppercase">Session Arc</span>
        <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Session Arc Mode">
          {ARC_MODES.map(({ id, label, hint, Icon }) => {
            const selected = config.arcMode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onConfigChange({ ...config, arcMode: id })}
                className={`flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-[2px] border px-2.5 py-2 text-left transition-colors ${
                  selected
                    ? 'border-accent bg-accent/20 text-text shadow-[0_0_16px_rgba(255,107,26,0.14)]'
                    : 'border-border bg-control text-muted hover:text-text'
                }`}
              >
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  <Icon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  {label}
                </span>
                <span className="mt-0.5 text-[10px] text-muted">{hint}</span>
              </button>
            );
          })}
        </div>
      </div>

      {presets.length > 3 ? (
        <div className="flex flex-col gap-2">
          <span className="font-mono text-[11px] text-muted uppercase">Saved Presets</span>
          <div className="flex flex-wrap gap-1.5">
            {presets.slice(3).map((preset) => {
              const active = preset.id === activePresetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPreset(preset)}
                  className={`min-h-9 cursor-pointer rounded-[2px] border px-2.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-accent bg-accent/15 text-accent'
                      : 'border-border bg-control text-text hover:border-muted'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <div className="grid gap-3 rounded-[2px] border border-border bg-control/60 p-3 sm:grid-cols-2">
        <RangeSlider
          id="target-energy-quick"
          label="Energy Level"
          min={0.05}
          max={0.95}
          step={0.01}
          value={config.targetEnergy}
          displayValue={`${Math.round(config.targetEnergy * 100)}%`}
          onChange={(targetEnergy) => onConfigChange({ ...config, targetEnergy })}
        />
        <RangeSlider
          id="crossfade-seconds-quick"
          label="Crossfade Blend"
          min={0}
          max={6}
          step={1}
          value={crossfadeSeconds}
          displayValue={crossfadeSeconds === 0 ? 'Off' : `${crossfadeSeconds}s`}
          onChange={onCrossfadeChange}
        />
      </div>

      <div className="border-t border-border pt-3">
        <button
          type="button"
          aria-expanded={fineTuneOpen}
          onClick={() => setFineTuneOpen((prev) => !prev)}
          className="flex min-h-10 w-full cursor-pointer items-center justify-between rounded-[2px] border border-border bg-control px-3 py-2 text-xs font-medium text-text transition-colors hover:border-muted"
        >
          <span>Fine-Tune Parameters</span>
          {fineTuneOpen ? (
            <ChevronUp className="h-4 w-4 text-accent" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
          )}
        </button>

        {fineTuneOpen ? (
          <div className="mt-3 flex flex-col gap-4 border-t border-border pt-4">
            <div className="flex items-center justify-between gap-2 rounded-[2px] border border-border bg-control px-3 py-2">
              <div className="flex items-center gap-2">
                <Activity className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="text-xs font-medium text-text">Tap Tempo</span>
                  <span className="text-[10px] text-muted">
                    {lastTapBpm ? `Locked around ${lastTapBpm} BPM` : 'Tap 2+ beats to set BPM'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleTapTempo}
                className="min-h-8 cursor-pointer rounded-[2px] border border-accent/60 bg-accent/15 px-3 font-mono text-[11px] font-semibold text-accent transition-transform active:scale-95 hover:bg-accent hover:text-on-accent"
              >
                TAP
              </button>
            </div>

            <RangeSlider
              id="energy-tolerance"
              label="Energy Band (±)"
              min={0.05}
              max={0.45}
              step={0.01}
              value={config.energyTolerance}
              displayValue={`±${config.energyTolerance.toFixed(2)}`}
              onChange={(energyTolerance) => onConfigChange({ ...config, energyTolerance })}
            />

            <div className="grid grid-cols-2 gap-3">
              <RangeSlider
                id="bpm-min"
                label="BPM Floor"
                min={50}
                max={180}
                step={1}
                value={config.bpmRange.min}
                displayValue={`${config.bpmRange.min}`}
                onChange={(min) => {
                  const safeMin = Math.max(50, Math.min(180, Math.round(min)));
                  onConfigChange({
                    ...config,
                    bpmRange: { min: safeMin, max: Math.max(safeMin, config.bpmRange.max) },
                  });
                }}
              />
              <RangeSlider
                id="bpm-max"
                label="BPM Ceiling"
                min={60}
                max={200}
                step={1}
                value={config.bpmRange.max}
                displayValue={`${config.bpmRange.max}`}
                onChange={(max) => {
                  const safeMax = Math.max(60, Math.min(200, Math.round(max)));
                  onConfigChange({
                    ...config,
                    bpmRange: { min: Math.min(config.bpmRange.min, safeMax), max: safeMax },
                  });
                }}
              />
            </div>

            <RangeSlider
              id="cooldown-tracks"
              label="Artist Cooldown"
              min={0}
              max={8}
              step={1}
              value={config.cooldownTracks}
              displayValue={`${config.cooldownTracks} tracks`}
              onChange={(cooldownTracks) => onConfigChange({ ...config, cooldownTracks })}
            />

            <div className="flex flex-col gap-2 border-t border-border pt-3">
              <span className="font-mono text-[10px] text-muted uppercase">
                Listening Guardrails &amp; DJ Flow
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  aria-pressed={guardrails.djFlowLock}
                  onClick={() => updateGuardrails({ djFlowLock: !guardrails.djFlowLock })}
                  className={`min-h-8 cursor-pointer rounded-[2px] border px-2 font-mono text-[10px] uppercase transition-colors ${
                    guardrails.djFlowLock
                      ? 'border-cyan bg-cyan/15 text-cyan font-semibold'
                      : 'border-border bg-control text-muted hover:text-text'
                  }`}
                >
                  DJ Flow Lock (±8 BPM)
                </button>
                <button
                  type="button"
                  aria-pressed={guardrails.excludeLive}
                  onClick={() => updateGuardrails({ excludeLive: !guardrails.excludeLive })}
                  className={`min-h-8 cursor-pointer rounded-[2px] border px-2 font-mono text-[10px] uppercase transition-colors ${
                    guardrails.excludeLive
                      ? 'border-accent bg-accent/15 text-accent font-semibold'
                      : 'border-border bg-control text-muted hover:text-text'
                  }`}
                >
                  Skip Live Versions
                </button>
                <button
                  type="button"
                  aria-pressed={guardrails.excludeRemix}
                  onClick={() => updateGuardrails({ excludeRemix: !guardrails.excludeRemix })}
                  className={`min-h-8 cursor-pointer rounded-[2px] border px-2 font-mono text-[10px] uppercase transition-colors ${
                    guardrails.excludeRemix
                      ? 'border-accent bg-accent/15 text-accent font-semibold'
                      : 'border-border bg-control text-muted hover:text-text'
                  }`}
                >
                  Skip Remixes
                </button>
                <label className="flex items-center justify-between rounded-[2px] border border-border bg-control px-2 font-mono text-[10px] text-muted">
                  <span>Max Len</span>
                  <select
                    aria-label="Maximum track duration"
                    value={guardrails.maxDurationMin ?? ''}
                    onChange={(event) => {
                      const v = event.target.value;
                      updateGuardrails({ maxDurationMin: v ? Number(v) : null });
                    }}
                    className="bg-transparent text-text focus:outline-none"
                  >
                    <option value="">Off</option>
                    <option value="5">5m</option>
                    <option value="8">8m</option>
                    <option value="12">12m</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {blockedArtists.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="flex items-center justify-between font-mono text-[11px] text-muted uppercase">
            <span className="inline-flex items-center gap-1.5">
              <Ban className="h-3 w-3 text-accent" aria-hidden="true" />
              Blocked Artists ({blockedArtists.length})
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {blockedArtists.map((artist) => (
              <span
                key={artist}
                className="inline-flex items-center gap-1 rounded-[2px] border border-border bg-control px-2 py-1 font-mono text-[11px] text-text"
              >
                <span className="max-w-[10rem] truncate">{artist}</span>
                {onUnblockArtist ? (
                  <button
                    type="button"
                    aria-label={`Unblock ${artist}`}
                    onClick={() => onUnblockArtist(artist)}
                    className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-[2px] text-muted transition-colors hover:text-accent"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                ) : null}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <form onSubmit={handleSave} className="flex gap-2 border-t border-border pt-3">
        <label htmlFor="preset-name-input" className="sr-only">
          Preset name
        </label>
        <input
          id="preset-name-input"
          type="text"
          value={presetName}
          onChange={(event) => setPresetName(event.target.value)}
          placeholder="Save curve as preset"
          maxLength={80}
          className="min-w-0 flex-1 rounded-[2px] border border-border bg-control px-2.5 py-2 text-xs text-text placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={!presetName.trim() || saving}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3 py-1.5 text-xs font-medium text-text transition-colors hover:border-accent disabled:cursor-not-allowed disabled:opacity-50"
          title={isAuthenticated ? 'Save preset to Neon Postgres' : 'Save preset for this session'}
        >
          <BookmarkPlus className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          Save
        </button>
      </form>
    </div>
  );
}

export const MoodArcDeck = memo(MoodArcDeckComponent);
