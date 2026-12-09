'use client';

import { useEffect, useState } from 'react';
import { Check, Clock, Layers, Plus, Share2, Sparkles, Terminal, X } from 'lucide-react';
import { inferIntentHeuristic } from '@/lib/ai/heuristics';
import { getTimeOfDayVibes } from '@/lib/timeOfDayVibes';
import type {
  BehaviorSignal,
  IntentConfigResult,
  IntentSessionContext,
  VibePreset,
} from '@/types/queue';

interface AiCommandBarProps {
  behaviorSignals: BehaviorSignal[];
  sessionContext?: IntentSessionContext;
  contextStack?: string[];
  presets: VibePreset[];
  activePresetId: string | null;
  lastIntentReasoning: string | null;
  lastIntentProvider: 'gemini' | 'heuristic' | null;
  highlighted?: boolean;
  onApplyIntent: (intent: IntentConfigResult) => Promise<void> | void;
  onSelectPreset: (preset: VibePreset) => void;
  onClearContextStack?: () => void;
  onCopyShareUrl?: (prompt: string) => Promise<void> | void;
}

const LAYER_MODIFIERS = [
  'Slower',
  'Faster',
  'Darker',
  'Uplifting',
  'Acoustic',
  'More Vocals',
  'Instrumental',
] as const;

export function AiCommandBar({
  behaviorSignals,
  sessionContext,
  contextStack = [],
  presets,
  activePresetId,
  lastIntentReasoning,
  highlighted = false,
  onApplyIntent,
  onSelectPreset,
  onClearContextStack,
  onCopyShareUrl,
}: AiCommandBarProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [localHour, setLocalHour] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        setLocalHour(new Date().getHours());
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const runIntentForStack = async (nextStack: string[], primaryPrompt: string) => {
    const cleaned = nextStack.map((item) => item.trim()).filter(Boolean).slice(-5);
    const trimmedPrompt = primaryPrompt.trim() || cleaned.join(', ');
    if (!trimmedPrompt || loading) {
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    const recentSignals = behaviorSignals.slice(-10);
    try {
      const res = await fetch('/api/ai/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmedPrompt,
          contextStack: cleaned,
          behaviorSignals: recentSignals,
          sessionContext,
        }),
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        await onApplyIntent(
          inferIntentHeuristic(trimmedPrompt, recentSignals, sessionContext, cleaned),
        );
        return;
      }
      const data = (await res.json()) as IntentConfigResult & { error?: string };
      if (!res.ok) {
        if (res.status === 400 || res.status === 429) {
          setErrorMessage(data.error ?? 'Could not parse session intent.');
          return;
        }
        await onApplyIntent(
          inferIntentHeuristic(trimmedPrompt, recentSignals, sessionContext, cleaned),
        );
        return;
      }
      await onApplyIntent({
        ...data,
        contextStack: data.contextStack && data.contextStack.length > 0 ? data.contextStack : cleaned,
      });
      setPrompt('');
    } catch {
      await onApplyIntent(
        inferIntentHeuristic(trimmedPrompt, recentSignals, sessionContext, cleaned),
      );
      setPrompt('');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNew = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) {
      return;
    }
    void runIntentForStack([trimmed], trimmed);
  };

  const handleLayerPrompt = (layerText: string) => {
    const trimmed = layerText.trim();
    if (!trimmed || loading) {
      return;
    }
    const alreadyExists = contextStack.some(
      (item) => item.toLowerCase() === trimmed.toLowerCase(),
    );
    const nextStack = alreadyExists ? contextStack : [...contextStack, trimmed].slice(-5);
    void runIntentForStack(nextStack, trimmed);
  };

  const handleRemoveLayer = (index: number) => {
    const nextStack = contextStack.filter((_, idx) => idx !== index);
    if (nextStack.length === 0) {
      onClearContextStack?.();
      return;
    }
    void runIntentForStack(nextStack, nextStack.join(', '));
  };

  const earlySkipsCount = behaviorSignals.filter((item) => item.kind === 'skipped_early').length;
  const quickPresets = presets.slice(0, 3);
  const timeVibes = localHour !== null ? getTimeOfDayVibes(localHour) : [];

  return (
    <section
      data-tour="ai-command"
      aria-label="AI Intent Command Bar"
      className={`flex w-full min-w-0 flex-col gap-2.5 transition-colors ${
        highlighted ? 'rounded-[2px] border border-accent p-2.5 bg-deck/70' : ''
      }`}
    >
      <form
        onSubmit={handleSubmitNew}
        className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center"
      >
        <div className="relative min-w-0 flex-1">
          <Terminal
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-accent"
            aria-hidden="true"
          />
          <label htmlFor="ai-intent-input" className="sr-only">
            Describe your activity or session vibe
          </label>
          <input
            id="ai-intent-input"
            type="text"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={
              contextStack.length > 0
                ? 'Type a new vibe or add a mood layer (e.g. slower, darker, acoustic)'
                : 'Describe your vibe (e.g. 90s R&B rainy night, gym hip-hop, indie folk)'
            }
            maxLength={400}
            className="min-h-12 w-full rounded-[2px] border border-border bg-deck/90 pl-10 pr-10 text-sm text-text placeholder:text-muted backdrop-blur transition-colors focus:border-accent focus:shadow-[0_0_20px_rgba(255,107,26,0.16)]"
          />
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-[2px] border border-border bg-control px-1.5 py-0.5 font-mono text-[10px] text-muted sm:inline"
          >
            /
          </kbd>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {contextStack.length > 0 ? (
            <button
              type="button"
              disabled={!prompt.trim() || loading}
              onClick={() => handleLayerPrompt(prompt)}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-cyan bg-cyan/15 px-4 text-xs font-semibold tracking-wide text-cyan transition-colors hover:bg-cyan hover:text-canvas disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Layer Mood
            </button>
          ) : null}

          <button
            type="submit"
            disabled={!prompt.trim() || loading}
            className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-accent px-5 text-xs font-semibold tracking-wider text-on-accent uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 sm:flex-none"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {loading ? 'Curating…' : contextStack.length > 0 ? 'New Vibe' : 'Set Vibe'}
          </button>
        </div>
      </form>

      {contextStack.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 rounded-[2px] border border-cyan/35 bg-deck/75 px-2.5 py-2 backdrop-blur-md sm:gap-2 sm:px-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-cyan uppercase">
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Active Context
          </span>
          {contextStack.map((layer, index) => (
            <span
              key={`${layer}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-full border border-accent/60 bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-text"
            >
              <span>{layer}</span>
              <button
                type="button"
                aria-label={`Remove ${layer} context layer`}
                disabled={loading}
                onClick={() => handleRemoveLayer(index)}
                className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-control hover:text-text"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </span>
          ))}
          {onClearContextStack ? (
            <button
              type="button"
              onClick={onClearContextStack}
              className="ml-auto cursor-pointer font-mono text-[10px] text-muted uppercase transition-colors hover:text-accent"
            >
              Reset
            </button>
          ) : null}
        </div>
      ) : null}

      {contextStack.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Quick mood layer modifiers">
          <span className="font-mono text-[10px] text-muted uppercase">Layer on top:</span>
          {LAYER_MODIFIERS.map((modifier) => {
            const active = contextStack.some(
              (item) => item.toLowerCase() === modifier.toLowerCase(),
            );
            return (
              <button
                key={modifier}
                type="button"
                disabled={loading || active}
                onClick={() => handleLayerPrompt(modifier)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[10px] transition-colors disabled:cursor-default ${
                  active
                    ? 'border-cyan bg-cyan/20 text-cyan'
                    : 'border-border bg-control/80 text-muted hover:border-cyan hover:text-text'
                }`}
              >
                + {modifier}
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {quickPresets.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectPreset(preset)}
                className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 font-mono text-[11px] tracking-wide uppercase transition-all ${
                  active
                    ? 'border-accent bg-accent/18 font-semibold text-accent shadow-[0_0_14px_rgba(255,107,26,0.2)]'
                    : 'border-border/80 bg-control/85 text-text/80 hover:border-cyan/70 hover:text-cyan'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
          {contextStack.length === 0 && timeVibes.length > 0 ? (
            <>
              <span
                aria-hidden="true"
                className="mx-1 hidden h-4 w-px bg-border/80 sm:inline-block"
              />
              {timeVibes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={loading}
                  onClick={() => void runIntentForStack([item.prompt], item.prompt)}
                  className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border/80 bg-control/85 px-3 font-mono text-[11px] tracking-wide uppercase text-text/80 transition-all hover:border-cyan/70 hover:text-cyan disabled:opacity-45"
                >
                  <Clock className="h-3 w-3 text-cyan" aria-hidden="true" />
                  {item.label}
                </button>
              ))}
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-2.5">
          {earlySkipsCount > 0 ? (
            <span className="rounded-full border border-cyan/35 bg-cyan/10 px-2.5 py-1 font-mono text-[10px] text-cyan uppercase">
              Adapting · {earlySkipsCount} skip{earlySkipsCount > 1 ? 's' : ''}
            </span>
          ) : null}

          {onCopyShareUrl ? (
            <button
              type="button"
              onClick={() => {
                void Promise.resolve(onCopyShareUrl(prompt)).then(() => {
                  setCopiedShare(true);
                  setTimeout(() => setCopiedShare(false), 1800);
                });
              }}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-border/80 bg-deck/90 px-3 font-mono text-[11px] text-text transition-colors hover:border-cyan hover:text-cyan"
            >
              {copiedShare ? (
                <>
                  <Check className="h-3 w-3 text-cyan" aria-hidden="true" />
                  Copied Link
                </>
              ) : (
                <>
                  <Share2 className="h-3 w-3 text-accent" aria-hidden="true" />
                  Share Vibe
                </>
              )}
            </button>
          ) : null}
        </div>
      </div>

      {lastIntentReasoning ? (
        <div className="border-l-2 border-cyan pl-3 text-xs text-muted">
          <span className="text-text">{lastIntentReasoning}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <p role="status" className="text-xs text-accent">
          {errorMessage}
        </p>
      ) : null}
    </section>
  );
}
