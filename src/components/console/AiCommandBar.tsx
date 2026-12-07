'use client';

import { useState } from 'react';
import { Check, Share2, Sparkles, Terminal } from 'lucide-react';
import { inferIntentHeuristic } from '@/lib/ai/heuristics';
import type {
  BehaviorSignal,
  IntentConfigResult,
  IntentSessionContext,
  VibePreset,
} from '@/types/queue';

interface AiCommandBarProps {
  behaviorSignals: BehaviorSignal[];
  sessionContext?: IntentSessionContext;
  presets: VibePreset[];
  activePresetId: string | null;
  lastIntentReasoning: string | null;
  lastIntentProvider: 'gemini' | 'heuristic' | null;
  highlighted?: boolean;
  onApplyIntent: (intent: IntentConfigResult) => Promise<void> | void;
  onSelectPreset: (preset: VibePreset) => void;
  onCopyShareUrl?: (prompt: string) => Promise<void> | void;
}

export function AiCommandBar({
  behaviorSignals,
  sessionContext,
  presets,
  activePresetId,
  lastIntentReasoning,
  lastIntentProvider,
  highlighted = false,
  onApplyIntent,
  onSelectPreset,
  onCopyShareUrl,
}: AiCommandBarProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitPrompt = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || loading) {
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
          prompt: trimmed,
          behaviorSignals: recentSignals,
          sessionContext,
        }),
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        await onApplyIntent(inferIntentHeuristic(trimmed, recentSignals, sessionContext));
        return;
      }
      const data = (await res.json()) as IntentConfigResult & { error?: string };
      if (!res.ok) {
        if (res.status === 400 || res.status === 429) {
          setErrorMessage(data.error ?? 'Could not parse session intent.');
          return;
        }
        await onApplyIntent(inferIntentHeuristic(trimmed, recentSignals, sessionContext));
        return;
      }
      await onApplyIntent(data);
    } catch {
      await onApplyIntent(inferIntentHeuristic(trimmed, recentSignals, sessionContext));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitPrompt(prompt);
  };

  const earlySkipsCount = behaviorSignals.filter((item) => item.kind === 'skipped_early').length;
  const quickPresets = presets.slice(0, 3);

  return (
    <section
      data-tour="ai-command"
      aria-label="AI Intent Command Bar"
      className={`flex w-full min-w-0 flex-col gap-2.5 transition-colors ${
        highlighted ? 'rounded-[2px] border border-accent p-2.5 bg-deck/70' : ''
      }`}
    >
      <form
        onSubmit={handleSubmit}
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
            placeholder="Describe your session (e.g. 2am coding in the rain, start calm and build focus)"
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

        <button
          type="submit"
          disabled={!prompt.trim() || loading}
          className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-accent px-5 text-xs font-semibold tracking-wider text-on-accent uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {loading ? 'Tuning…' : 'Set Vibe'}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-4">
          {quickPresets.map((preset) => {
            const active = preset.id === activePresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset)}
                className={`cursor-pointer border-b pb-0.5 font-mono text-xs tracking-wide uppercase transition-colors ${
                  active
                    ? 'border-accent text-accent font-semibold'
                    : 'border-transparent text-text/80 hover:border-cyan hover:text-cyan'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {earlySkipsCount > 0 ? (
            <span className="font-mono text-[11px] text-cyan uppercase">
              ADAPTING TO {earlySkipsCount} SKIP{earlySkipsCount > 1 ? 'S' : ''}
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
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-deck px-2.5 font-mono text-[11px] text-text transition-colors hover:border-cyan hover:text-cyan"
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-cyan pl-3 text-xs">
          <span className="text-text">{lastIntentReasoning}</span>
          {lastIntentProvider ? (
            <span className="font-mono text-[10px] text-muted uppercase">
              {lastIntentProvider}
            </span>
          ) : null}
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
