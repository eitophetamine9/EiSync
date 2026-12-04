'use client';

import { useState } from 'react';
import { Sparkles, Terminal } from 'lucide-react';
import type { BehaviorSignal, IntentConfigResult } from '@/types/queue';

interface AiCommandBarProps {
  behaviorSignals: BehaviorSignal[];
  lastIntentReasoning: string | null;
  lastIntentProvider: 'gemini' | 'heuristic' | null;
  highlighted?: boolean;
  onApplyIntent: (intent: IntentConfigResult) => void;
}

const EXAMPLE_PROMPTS = [
  '2am coding in the rain, start calm and build focus',
  'Post-gym cooldown, no heavy vocals',
  'Late night highway drive, steady tempo',
] as const;

export function AiCommandBar({
  behaviorSignals,
  lastIntentReasoning,
  lastIntentProvider,
  highlighted = false,
  onApplyIntent,
}: AiCommandBarProps) {
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitPrompt = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || loading) {
      return;
    }

    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/ai/intent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          behaviorSignals: behaviorSignals.slice(-10),
        }),
      });
      const data = (await res.json()) as IntentConfigResult & { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error ?? 'Could not parse session intent.');
        return;
      }
      onApplyIntent(data);
    } catch {
      setErrorMessage('Network error while tuning session intent.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    void submitPrompt(prompt);
  };

  const earlySkipsCount = behaviorSignals.filter((item) => item.kind === 'skipped_early').length;

  return (
    <section
      data-tour="ai-command"
      aria-label="AI Intent Command Bar"
      className={`flex w-full min-w-0 flex-col gap-2.5 rounded-[2px] border bg-deck p-3 transition-colors ${
        highlighted ? 'border-accent' : 'border-border'
      }`}
    >
      <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Terminal
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-accent"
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
            className="min-h-11 w-full rounded-[2px] border border-border bg-control pl-9 pr-3 text-xs text-text placeholder:text-muted sm:text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={!prompt.trim() || loading}
          className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-accent px-4 text-xs font-semibold tracking-wide text-on-accent uppercase transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {loading ? 'Tuning…' : 'Set Vibe'}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {EXAMPLE_PROMPTS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => {
                setPrompt(example);
                void submitPrompt(example);
              }}
              className="max-w-full cursor-pointer rounded-[2px] border border-border bg-control px-2 py-1 text-left text-[11px] text-muted transition-colors hover:border-muted hover:text-text"
            >
              {example}
            </button>
          ))}
        </div>

        {earlySkipsCount > 0 ? (
          <span className="font-mono text-[10px] text-cue uppercase">
            ADAPTING TO {earlySkipsCount} EARLY SKIP{earlySkipsCount > 1 ? 'S' : ''}
          </span>
        ) : null}
      </div>

      {lastIntentReasoning ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs">
          <span className="text-text">{lastIntentReasoning}</span>
          {lastIntentProvider ? (
            <span className="font-mono text-[10px] text-muted uppercase">
              ENGINE: {lastIntentProvider}
            </span>
          ) : null}
        </div>
      ) : null}

      {errorMessage ? (
        <p role="status" className="text-xs text-cue">
          {errorMessage}
        </p>
      ) : null}
    </section>
  );
}
