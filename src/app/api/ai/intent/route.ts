import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { NextResponse, type NextRequest } from 'next/server';
import { inferIntentHeuristic } from '@/lib/ai/heuristics';
import type { ArcMode, BehaviorSignal, IntentConfigResult } from '@/types/queue';
import { CORE_MOOD_TAGS } from '@/types/track';

interface IntentRequestBody {
  prompt?: string;
  behaviorSignals?: BehaviorSignal[];
}

const INTENT_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    moods: {
      type: Type.ARRAY,
      items: { type: Type.STRING, enum: [...CORE_MOOD_TAGS] },
    },
    targetEnergy: { type: Type.NUMBER },
    energyBand: { type: Type.NUMBER },
    bpmFloor: { type: Type.NUMBER },
    bpmCeiling: { type: Type.NUMBER },
    sessionArc: {
      type: Type.STRING,
      enum: ['steady', 'ramp_up', 'wind_down'],
    },
    reasoning: { type: Type.STRING },
  },
  required: [
    'moods',
    'targetEnergy',
    'energyBand',
    'bpmFloor',
    'bpmCeiling',
    'sessionArc',
    'reasoning',
  ],
};

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function sanitizeIntentPayload(
  raw: Partial<IntentConfigResult>,
  fallback: IntentConfigResult,
): IntentConfigResult {
  const validMoods = Array.isArray(raw.moods)
    ? raw.moods.filter((mood): mood is string =>
        (CORE_MOOD_TAGS as readonly string[]).includes(String(mood)),
      )
    : [];

  const targetEnergy =
    typeof raw.targetEnergy === 'number' && Number.isFinite(raw.targetEnergy)
      ? Number(clamp(raw.targetEnergy, 0.05, 0.95).toFixed(2))
      : fallback.targetEnergy;

  const energyBand =
    typeof raw.energyBand === 'number' && Number.isFinite(raw.energyBand)
      ? Number(clamp(raw.energyBand, 0.05, 0.45).toFixed(2))
      : fallback.energyBand;

  const bpmFloor =
    typeof raw.bpmFloor === 'number' && Number.isFinite(raw.bpmFloor)
      ? Math.round(clamp(raw.bpmFloor, 50, 180))
      : fallback.bpmFloor;

  const bpmCeiling =
    typeof raw.bpmCeiling === 'number' && Number.isFinite(raw.bpmCeiling)
      ? Math.round(clamp(Math.max(bpmFloor + 10, raw.bpmCeiling), 60, 200))
      : Math.max(bpmFloor + 10, fallback.bpmCeiling);

  const sessionArc: ArcMode =
    raw.sessionArc === 'ramp_up' || raw.sessionArc === 'wind_down'
      ? raw.sessionArc
      : 'steady';

  const reasoning =
    typeof raw.reasoning === 'string' && raw.reasoning.trim().length > 0
      ? raw.reasoning.trim().slice(0, 180)
      : fallback.reasoning;

  return {
    moods: validMoods.length > 0 ? validMoods.slice(0, 4) : fallback.moods,
    targetEnergy,
    energyBand,
    bpmFloor,
    bpmCeiling,
    sessionArc,
    reasoning,
    provider: 'gemini',
  };
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as IntentRequestBody;
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

  if (!prompt || prompt.length > 400) {
    return NextResponse.json(
      { error: 'Enter a vibe or activity prompt (1–400 characters).' },
      { status: 400 },
    );
  }

  const behaviorSignals = Array.isArray(body.behaviorSignals)
    ? body.behaviorSignals.slice(-12)
    : [];

  const fallback = inferIntentHeuristic(prompt, behaviorSignals);
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return NextResponse.json(fallback);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const recentSkips = behaviorSignals
      .filter((item) => item.kind === 'skipped_early')
      .map((item) => `${item.artist} (energy=${item.energy ?? 'unknown'})`)
      .join(', ');

    const systemPrompt = [
      'You configure an audio queue mixer.',
      `Allowed moods: ${CORE_MOOD_TAGS.join(', ')}.`,
      'Return targetEnergy (0.05..0.95), energyBand (0.08..0.35), bpmFloor (55..170), bpmCeiling (70..195), sessionArc (steady | ramp_up | wind_down), and a concise 1-sentence reasoning.',
      recentSkips ? `Recent early skips (<20s): ${recentSkips}. Adjust energy away from skipped tracks.` : '',
      `User prompt: "${prompt}"`,
    ]
      .filter(Boolean)
      .join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: systemPrompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: INTENT_RESPONSE_SCHEMA,
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return NextResponse.json(fallback);
    }

    const parsed = JSON.parse(text) as Partial<IntentConfigResult>;
    return NextResponse.json(sanitizeIntentPayload(parsed, fallback));
  } catch {
    return NextResponse.json(fallback);
  }
}
