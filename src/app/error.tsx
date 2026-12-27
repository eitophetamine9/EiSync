'use client';

import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <main className="mx-auto flex min-h-[75dvh] w-full max-w-2xl flex-col items-center justify-center px-6 py-16 text-center">
      <div className="w-full rounded-[2px] border border-border bg-deck/90 p-8 shadow-2xl backdrop-blur-md">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[2px] border border-accent/40 bg-accent/10 text-accent">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <p className="font-mono text-xs tracking-widest text-cyan uppercase">SIGNAL INTERRUPTED</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text">
          Something went off-beat
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          {error.message || 'An unexpected error interrupted this view. Your saved crates and queue settings remain intact.'}
        </p>
        {error.digest ? (
          <p className="mt-2 font-mono text-[11px] text-muted/80">
            Reference: {error.digest}
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-[2px] border border-accent bg-accent px-4 py-2 text-sm font-medium text-canvas transition-opacity hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry View
          </button>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-border bg-control px-4 py-2 text-sm font-medium text-text transition-colors hover:border-cyan"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Back to Overview
          </Link>
        </div>
      </div>
    </main>
  );
}
