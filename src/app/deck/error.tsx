'use client';

import Link from 'next/link';
import { AlertTriangle, RefreshCw, Trash2 } from 'lucide-react';

interface DeckErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function DeckError({ error, reset }: DeckErrorProps) {
  const handleResetLocalCache = () => {
    try {
      window.localStorage.removeItem('eisync.queue.state');
      window.localStorage.removeItem('eisync.session.v1');
    } catch {
      void 0;
    }
    reset();
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-6 py-12 text-center">
      <div className="w-full rounded-[2px] border border-border bg-deck/90 p-8 backdrop-blur-md">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[2px] border border-accent/40 bg-accent/10 text-accent">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs tracking-widest text-cyan uppercase">STUDIO DECK RECOVERY</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text">
          Deck workspace encountered an error
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {error.message || 'An unexpected playback or queue state error occurred. You can retry the deck or clear local queue cache without losing cloud crates.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[2px] border border-accent bg-accent px-4 py-2 text-sm font-medium text-canvas transition-opacity hover:opacity-90"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Reload Deck
          </button>
          <button
            type="button"
            onClick={handleResetLocalCache}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[2px] border border-border bg-control px-4 py-2 text-sm font-medium text-text transition-colors hover:border-cyan"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Reset Local Queue Cache
          </button>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-border bg-deck px-4 py-2 text-sm font-medium text-muted transition-colors hover:text-text"
          >
            Exit to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
