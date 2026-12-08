import type { ArcMode, QueueConfig } from '@/types/queue';
import { CORE_MOOD_TAGS, type MoodTag } from '@/types/track';

export interface DecodedVibeParams {
  prompt: string | null;
  contextStack: string[];
  configPatch: Partial<QueueConfig>;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function encodeVibeSearchParams(
  config: QueueConfig,
  prompt?: string,
  contextStack?: string[],
): string {
  const params = new URLSearchParams();
  const cleanStack = (contextStack ?? [])
    .map((item) => item.trim().slice(0, 80))
    .filter(Boolean)
    .slice(0, 5);
  if (cleanStack.length > 0) {
    params.set('stack', cleanStack.join('|'));
  }
  const cleanPrompt = prompt?.trim().slice(0, 200);
  if (cleanPrompt) {
    params.set('vibe', cleanPrompt);
  }
  if (config.moodFilters.length > 0) {
    params.set('moods', config.moodFilters.slice(0, 4).join(','));
  }
  params.set('energy', config.targetEnergy.toFixed(2));
  params.set('bpmMin', String(Math.round(config.bpmRange.min)));
  params.set('bpmMax', String(Math.round(config.bpmRange.max)));
  params.set('arc', config.arcMode);
  return params.toString();
}

export function decodeVibeSearchParams(
  input: string | URLSearchParams,
): DecodedVibeParams | null {
  const params = typeof input === 'string' ? new URLSearchParams(input) : input;
  const rawPrompt = params.get('vibe')?.trim().slice(0, 200) || null;
  const rawStack = params.get('stack');
  const contextStack = rawStack
    ? rawStack
        .split('|')
        .map((item) => item.trim().slice(0, 80))
        .filter(Boolean)
        .slice(0, 5)
    : rawPrompt
      ? [rawPrompt]
      : [];
  const rawMoods = params.get('moods');
  const rawEnergy = params.get('energy');
  const rawBpmMin = params.get('bpmMin');
  const rawBpmMax = params.get('bpmMax');
  const rawArc = params.get('arc');

  if (
    !rawPrompt &&
    contextStack.length === 0 &&
    !rawMoods &&
    !rawEnergy &&
    !rawBpmMin &&
    !rawBpmMax &&
    !rawArc
  ) {
    return null;
  }

  const configPatch: Partial<QueueConfig> = {};

  if (rawMoods) {
    const valid = rawMoods
      .split(',')
      .map((item) => item.trim())
      .filter((item): item is MoodTag =>
        (CORE_MOOD_TAGS as readonly string[]).includes(item),
      )
      .slice(0, 4);
    if (valid.length > 0) {
      configPatch.moodFilters = valid;
    }
  }

  if (rawEnergy) {
    const parsedEnergy = Number(rawEnergy);
    if (Number.isFinite(parsedEnergy)) {
      configPatch.targetEnergy = Number(clamp(parsedEnergy, 0.05, 0.95).toFixed(2));
    }
  }

  const minVal = rawBpmMin ? Number(rawBpmMin) : NaN;
  const maxVal = rawBpmMax ? Number(rawBpmMax) : NaN;
  if (Number.isFinite(minVal) || Number.isFinite(maxVal)) {
    const minBpm = Number.isFinite(minVal) ? Math.round(clamp(minVal, 50, 180)) : 80;
    const maxBpm = Number.isFinite(maxVal)
      ? Math.round(clamp(Math.max(minBpm + 5, maxVal), 60, 200))
      : Math.max(minBpm + 30, 140);
    configPatch.bpmRange = { min: minBpm, max: maxBpm };
  }

  if (rawArc === 'steady' || rawArc === 'ramp_up' || rawArc === 'wind_down') {
    configPatch.arcMode = rawArc as ArcMode;
  }

  return {
    prompt: rawPrompt,
    contextStack,
    configPatch,
  };
}
