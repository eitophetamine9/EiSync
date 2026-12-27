import Link from 'next/link';
import { Disc3, Home, Radio } from 'lucide-react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader activePath="/" />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-16 text-center">
        <div className="w-full rounded-[2px] border border-border bg-deck/90 p-8 backdrop-blur-md">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-[2px] border border-cyan/40 bg-cyan/10 text-cyan">
            <Disc3 className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="font-mono text-xs tracking-widest text-accent uppercase">404 · DEAD AIR</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text">
            Track or route not found
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            The page or mixtape link you followed does not exist or may have been removed.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/deck"
              className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-accent bg-accent px-4 py-2 text-sm font-medium text-canvas transition-opacity hover:opacity-90"
            >
              <Radio className="h-4 w-4" aria-hidden="true" />
              Open Studio Deck
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-10 items-center gap-2 rounded-[2px] border border-border bg-control px-4 py-2 text-sm font-medium text-text transition-colors hover:border-cyan"
            >
              <Home className="h-4 w-4" aria-hidden="true" />
              Overview
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
