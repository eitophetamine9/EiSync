'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Menu, X } from 'lucide-react';

interface SiteHeaderProps {
  activePath: '/' | '/guide';
}

export function SiteHeader({ activePath }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="border-b border-border bg-canvas/85 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-3 text-text transition-opacity hover:opacity-90"
        >
          <span className="inline-flex h-10 w-12 shrink-0 items-center justify-center rounded-md bg-cream p-1">
            <Image
              src="/logo.png"
              alt="EiSync logo"
              width={44}
              height={40}
              className="h-full w-auto object-contain"
              priority
            />
          </span>
          <span className="font-mono text-sm font-semibold tracking-wider uppercase">
            EiSync
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          <Link
            href="/"
            className={`text-xs font-medium tracking-wide uppercase transition-colors ${
              activePath === '/' ? 'text-text' : 'text-muted hover:text-text'
            }`}
          >
            Overview
          </Link>
          <Link
            href="/guide"
            className={`text-xs font-medium tracking-wide uppercase transition-colors ${
              activePath === '/guide' ? 'text-text' : 'text-muted hover:text-text'
            }`}
          >
            How It Works
          </Link>
          <Link
            href="/deck"
            className="inline-flex min-h-10 items-center rounded-[2px] bg-accent px-4 text-xs font-semibold tracking-wide text-on-accent uppercase transition-opacity hover:opacity-90"
          >
            Launch Studio
          </Link>
        </nav>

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
            className="flex min-h-11 items-center rounded-[2px] border border-border bg-control px-3 text-xs font-medium uppercase text-text"
          >
            Overview
          </Link>
          <Link
            href="/guide"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-11 items-center rounded-[2px] border border-border bg-control px-3 text-xs font-medium uppercase text-text"
          >
            How It Works
          </Link>
          <Link
            href="/deck"
            onClick={() => setMenuOpen(false)}
            className="flex min-h-11 items-center justify-center rounded-[2px] bg-accent px-3 text-xs font-semibold uppercase text-on-accent"
          >
            Launch Studio
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
