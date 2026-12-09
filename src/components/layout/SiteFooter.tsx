import Image from 'next/image';
import Link from 'next/link';
import { WaveDivider } from '@/components/layout/WaveDivider';

export function SiteFooter() {
  return (
    <footer className="mt-auto w-full">
      <WaveDivider />
      <div className="border-t border-border/60 bg-deck/95">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-5">
          <div className="flex flex-col gap-3 lg:col-span-2">
            <Link href="/" className="inline-flex w-fit items-center gap-2.5 text-text">
              <Image
                src="/logo.svg"
                alt="EiSync logo"
                width={36}
                height={32}
                className="h-8 w-auto object-contain"
              />
              <span className="font-mono text-sm font-semibold tracking-wider uppercase">
                EiSync
              </span>
            </Link>
            <p className="max-w-sm text-xs leading-relaxed text-muted">
              Intent-driven queue workstation unifying YouTube and Spotify into a single
              continuous audio arc shaped by your session energy and mood.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <span className="font-semibold text-text">Workspace</span>
            <Link href="/" className="text-muted transition-colors hover:text-cyan">
              Overview
            </Link>
            <Link href="/deck" className="text-muted transition-colors hover:text-cyan">
              Launch Studio
            </Link>
            <Link href="/guide" className="text-muted transition-colors hover:text-cyan">
              Operator Manual
            </Link>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <span className="font-semibold text-text">Engine</span>
            <Link href="/deck" className="text-muted transition-colors hover:text-accent">
              AI Vibe Steering
            </Link>
            <Link href="/deck" className="text-muted transition-colors hover:text-accent">
              Crossfade Transitions
            </Link>
            <Link href="/guide" className="text-muted transition-colors hover:text-accent">
              Spotify Setup
            </Link>
          </div>

          <div className="flex flex-col gap-2 text-xs">
            <span className="font-semibold text-text">Controls</span>
            <span className="font-mono text-[11px] text-muted">Space — Play / Pause</span>
            <span className="font-mono text-[11px] text-muted">N — Skip Track</span>
            <span className="font-mono text-[11px] text-muted">R — Re-roll Queue</span>
            <span className="font-mono text-[11px] text-muted">? — Shortcut Map</span>
          </div>
        </div>

        <div className="border-t border-border/80">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 font-mono text-[11px] text-muted sm:px-6">
            <span>EiSync v1.4</span>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/privacy" className="transition-colors hover:text-cyan">
                Privacy Policy
              </Link>
              <Link href="/terms" className="transition-colors hover:text-cyan">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
