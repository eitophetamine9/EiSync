import type {
  ArcMode,
  BehaviorSignal,
  IntentConfigResult,
  IntentSessionContext,
} from '@/types/queue';
import { CORE_MOOD_TAGS, type CoreMoodTag } from '@/types/track';

export interface AutotagCandidate {
  id: string;
  title: string;
  artist: string;
}

export interface AutotagOutput {
  id: string;
  moodTags: CoreMoodTag[];
  energy: number;
  bpm: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function buildHeuristicSearchQueries(prompt: string, moods: CoreMoodTag[]): string[] {
  const cleaned = prompt
    .replace(/\b(i want|give me|play|songs?|music|tracks?|playlist|vibes?|something|that feels?)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const queries: string[] = [];
  if (cleaned.length >= 2) {
    queries.push(`${cleaned} official audio`);
    queries.push(`${cleaned} songs`);
  }

  const moodSeed = moods.slice(0, 2).join(' ').toLowerCase();
  if (moodSeed) {
    queries.push(`${moodSeed} music official audio`);
  }

  return Array.from(new Set(queries)).slice(0, 3);
}

export function inferIntentHeuristic(
  prompt: string,
  behaviorSignals: BehaviorSignal[] = [],
  sessionContext?: IntentSessionContext,
): IntentConfigResult {
  const lower = prompt.toLowerCase();
  const moods = new Set<CoreMoodTag>();

  if (/rain|night|2am|midnight|late|dark/.test(lower)) moods.add('Late-Night');
  if (/cod|work|study|deep|focus|read|flow/.test(lower)) moods.add('Focus');
  if (/chill|calm|relax|lo-?fi|coffee|slow/.test(lower)) moods.add('Chill');
  if (/gym|run|sprint|workout|hype|upbeat|party/.test(lower)) moods.add('Upbeat');
  if (/heavy|metal|techno|hard|intense|bass/.test(lower)) moods.add('Heavy');
  if (/sad|melanchol|blue|lonely|moody/.test(lower)) moods.add('Melancholic');
  if (/ambient|drone|space|pad|instrumental/.test(lower)) moods.add('Ambient');
  if (/drive|road|highway|cruise|car/.test(lower)) moods.add('Drive');

  if (moods.size === 0 && sessionContext?.moods && sessionContext.moods.length > 0) {
    for (const tag of sessionContext.moods) {
      if ((CORE_MOOD_TAGS as readonly string[]).includes(tag)) {
        moods.add(tag as CoreMoodTag);
      }
    }
  }

  if (moods.size === 0) {
    moods.add('Focus');
    moods.add('Chill');
  }

  let sessionArc: ArcMode = sessionContext?.arcMode ?? 'steady';
  if (/build|ramp|warm up|start calm|escalate|gradually up/.test(lower)) {
    sessionArc = 'ramp_up';
  } else if (/cool|wind down|sleep|relax|slow down|taper/.test(lower)) {
    sessionArc = 'wind_down';
  }

  let targetEnergy = sessionContext?.targetEnergy ?? 0.5;
  let bpmFloor = sessionContext?.bpmFloor ?? 85;
  let bpmCeiling = sessionContext?.bpmCeiling ?? 132;

  const isRelativeFaster = /\b(faster|speed up|more energy|higher energy|pump|harder|boost)\b/.test(
    lower,
  );
  const isRelativeSlower = /\b(slower|slow down|softer|less energy|lower energy|mellow)\b/.test(
    lower,
  );

  if (sessionContext?.targetEnergy !== undefined && (isRelativeFaster || isRelativeSlower)) {
    if (isRelativeFaster) {
      targetEnergy = clamp(targetEnergy + 0.14, 0.15, 0.95);
      bpmFloor = Math.min(160, bpmFloor + 12);
      bpmCeiling = Math.min(190, bpmCeiling + 14);
    } else {
      targetEnergy = clamp(targetEnergy - 0.14, 0.12, 0.9);
      bpmFloor = Math.max(55, bpmFloor - 12);
      bpmCeiling = Math.max(bpmFloor + 15, bpmCeiling - 12);
    }
  } else if (moods.has('Heavy') || moods.has('Upbeat')) {
    targetEnergy = 0.78;
    bpmFloor = 115;
    bpmCeiling = 165;
  } else if (moods.has('Ambient') || moods.has('Chill')) {
    targetEnergy = 0.34;
    bpmFloor = 68;
    bpmCeiling = 112;
  } else if (moods.has('Late-Night') || moods.has('Focus')) {
    targetEnergy = 0.44;
    bpmFloor = 84;
    bpmCeiling = 126;
  }

  if (/no sad|no melanchol/.test(lower)) {
    moods.delete('Melancholic');
  }

  if (/no heavy|soft|quiet|calm|gentle/.test(lower)) {
    targetEnergy = Math.min(targetEnergy, 0.4);
    bpmCeiling = Math.min(bpmCeiling, 122);
  }

  const earlySkips = behaviorSignals.filter((s) => s.kind === 'skipped_early');
  if (earlySkips.length > 0) {
    const avgSkippedEnergy =
      earlySkips.reduce((sum, item) => sum + (item.energy ?? 0.6), 0) / earlySkips.length;
    if (avgSkippedEnergy >= targetEnergy) {
      targetEnergy = clamp(targetEnergy - 0.08, 0.15, 0.9);
    }
  }

  const moodList = Array.from(moods).slice(0, 3);
  return {
    moods: moodList,
    targetEnergy: Number(targetEnergy.toFixed(2)),
    energyBand: 0.16,
    bpmFloor,
    bpmCeiling,
    sessionArc,
    reasoning: `Tuned ${moodList.join(' + ')} with ${sessionArc.replace('_', ' ')} energy around ${targetEnergy.toFixed(2)}.`,
    searchQueries: buildHeuristicSearchQueries(prompt, moodList),
    provider: 'heuristic',
  };
}

export function inferTrackAutotagHeuristic(track: AutotagCandidate): AutotagOutput {
  const text = `${track.title} ${track.artist}`.toLowerCase();
  const moods = new Set<CoreMoodTag>();

  if (/lofi|lo-fi|chill|acoustic|piano|rain|coffee|soft/.test(text)) moods.add('Chill');
  if (/night|midnight|dark|shadow|dub|nocturne|late/.test(text)) moods.add('Late-Night');
  if (/study|focus|beats|instrumental|synth|minimal|coding/.test(text)) moods.add('Focus');
  if (/ambient|drone|ocean|sleep|meditation|space/.test(text)) moods.add('Ambient');
  if (/drive|highway|neon|retrowave|outrun|cruise/.test(text)) moods.add('Drive');
  if (/mix|dance|club|house|pop|funk|upbeat/.test(text)) moods.add('Upbeat');
  if (/techno|metal|rock|hard|phonk|bass|trap|heavy/.test(text)) moods.add('Heavy');
  if (/sad|cry|lonely|echo|blue|slowed|reverb/.test(text)) moods.add('Melancholic');

  if (moods.size === 0) {
    moods.add('Focus');
    moods.add('Late-Night');
  }

  let energy = 0.48;
  let bpm = 114;

  if (moods.has('Heavy')) {
    energy = 0.82;
    bpm = 136;
  } else if (moods.has('Upbeat') || moods.has('Drive')) {
    energy = 0.68;
    bpm = 124;
  } else if (moods.has('Ambient') || moods.has('Chill')) {
    energy = 0.3;
    bpm = 88;
  } else if (moods.has('Melancholic')) {
    energy = 0.36;
    bpm = 96;
  }

  return {
    id: track.id,
    moodTags: Array.from(moods).filter((m): m is CoreMoodTag =>
      (CORE_MOOD_TAGS as readonly string[]).includes(m),
    ),
    energy,
    bpm,
  };
}
