'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, Play, X } from 'lucide-react';
import { EqualizerBars } from '@/components/ui/EqualizerBars';

interface SiteHeaderProps {
  activePath: '/' | '/guide';
}

export function SiteHeader({ activePath }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          <Link
            href="/"
            className={`text-xs font-medium tracking-wide transition-colors ${
              activePath === '/' ? 'text-text' : 'text-muted hover:text-cyan'
            }`}
          >
            Overview
          </Link>
          <Link
            href="/guide"
            className={`text-xs font-medium tracking-wide transition-colors ${
              activePath === '/guide' ? 'text-text' : 'text-muted hover:text-cyan'
            }`}
          >
            How It Works
          </Link>
        </nav>

        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-text transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-full border border-border/70 bg-deck/90 p-1 shadow-[0_0_24px_rgba(77,201,230,0.2)]">
            <Image
              src="/logo.svg"
              alt="EiSync logo"
              width={40}
              height={36}
              className="h-full w-auto object-contain"
              priority
            />
          </span>
          <span className="font-mono text-sm font-semibold tracking-wider uppercase">
            EiSync
          </span>
        </Link>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/deck"
            className="inline-flex min-h-10 items-center gap-2.5 rounded-full border border-border bg-deck/90 px-3.5 text-xs font-medium text-text transition-colors hover:border-cyan"
          >
            <EqualizerBars active />
            <span className="font-mono text-[11px] text-cyan">Start Listening</span>
            <Play className="h-3 w-3 text-accent" aria-hidden="true" />
          </Link>
          <Link
            href="/deck"
            className="inline-flex min-h-10 items-center rounded-[2px] bg-accent px-4 text-xs font-semibold tracking-wide text-on-accent transition-opacity hover:opacity-90"
          >
            Launch Studio
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="public-mobile-nav"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-text md:hidden"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen ? (
        <nav
          id="public-mobile-nav"
          aria-label="Mobile navigation"
          className="flex flex-col gap-2 border-t border-border bg-deck px-4 py-3 md:hidden"
        >
          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-11 items-center rounded-[2px] border border-border bg-control px-3 text-xs font-medium text-text"
          >
            Overview
          </Link>
          <Link
            href="/guide"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-11 items-center rounded-[2px] border border-border bg-control px-3 text-xs font-medium text-text"
          >
            How It Works
          </Link>
          <Link
            href="/deck"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-11 items-center justify-center gap-2 rounded-[2px] bg-accent px-3 text-xs font-semibold text-on-accent"
          >
            <EqualizerBars active />
            Launch Studio
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
