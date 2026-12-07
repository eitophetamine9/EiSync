'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Disc3, Radio, Sparkles } from 'lucide-react';
import { LandingQueuePreview } from '@/components/landing/LandingQueuePreview';
import { EqualizerBars } from '@/components/ui/EqualizerBars';

interface StageSlide {
  id: string;
  label: string;
  caption: string;
}

const STAGE_SLIDES: readonly StageSlide[] = [
  {
    id: 'queue',
    label: 'Live Queue Simulation',
    caption: 'Switch presets to inspect how tracks are ranked by energy arc and BPM.',
  },
  {
    id: 'intent',
    label: 'Context-Aware AI Curation',
    caption: 'Prompt any genre, mood, or follow-up adjustment without exhausting YouTube quota.',
  },
  {
    id: 'handoff',
    label: 'Cross-Source Auto-Fallback',
    caption: 'Lazy YouTube audio resolution and 0–6s crossfade keep sessions uninterrupted.',
  },
];

export function HeroStageSwitcher() {
  const [slideIndex, setSlideIndex] = useState(0);
  const activeSlide = STAGE_SLIDES[slideIndex] ?? STAGE_SLIDES[0]!;

  const handlePrev = () => {
    setSlideIndex((prev) => (prev - 1 + STAGE_SLIDES.length) % STAGE_SLIDES.length);
  };

  const handleNext = () => {
    setSlideIndex((prev) => (prev + 1) % STAGE_SLIDES.length);
  };

  return (
    <div className="relative mx-auto w-full max-w-5xl min-w-0">
      <div className="relative flex items-center gap-2 sm:gap-4">
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous studio view"
          className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-accent/60 bg-deck/90 text-accent shadow-[0_0_20px_rgba(255,107,26,0.2)] transition-transform hover:scale-105 hover:border-accent sm:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 rounded-[4px] border border-border/90 bg-canvas/85 p-3 shadow-[0_20px_60px_rgba(0,0,0,0.65)] backdrop-blur-md sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
            <div className="flex items-center gap-2">
              <EqualizerBars active />
              <span className="font-mono text-xs font-medium text-text">
                {activeSlide.label}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {STAGE_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Show ${slide.label}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-2 cursor-pointer rounded-full transition-all ${
                    idx === slideIndex ? 'w-6 bg-accent' : 'w-2 bg-border hover:bg-muted'
                  }`}
                />
              ))}
            </div>
          </div>

          {activeSlide.id === 'queue' ? <LandingQueuePreview /> : null}

          {activeSlide.id === 'intent' ? (
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="flex flex-col justify-between gap-3 rounded-[2px] border border-border bg-deck p-4 sm:col-span-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-cyan">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    AI Prompt
                  </span>
                  <p className="mt-2 rounded-[2px] border border-accent/60 bg-control px-3 py-2 font-mono text-xs text-text">
                    90s R&amp;B rainy night drive, vocals
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                  <span className="rounded-[2px] border border-border bg-control px-2 py-0.5 text-cyan">
                    Late-Night
                  </span>
                  <span className="rounded-[2px] border border-border bg-control px-2 py-0.5 text-cyan">
                    Drive
                  </span>
                  <span className="rounded-[2px] border border-border bg-control px-2 py-0.5 text-accent">
                    86–114 BPM
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-deck p-4 sm:col-span-7">
                <span className="font-mono text-[11px] text-muted">
                  Discovered at zero YouTube quota (iTunes + Deezer)
                </span>
                {[
                  { title: 'Ex-Factor', artist: 'Lauryn Hill', score: '96%' },
                  { title: 'Redbone', artist: 'Childish Gambino', score: '93%' },
                  { title: 'Adorn', artist: 'Miguel', score: '91%' },
                ].map((song) => (
                  <div
                    key={song.title}
                    className="flex items-center justify-between gap-2 rounded-[2px] border border-border bg-control px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-text">{song.title}</p>
                      <p className="truncate text-[11px] text-muted">{song.artist}</p>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-accent">
                      {song.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {activeSlide.id === 'handoff' ? (
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-deck p-4">
                <Disc3 className="h-4 w-4 text-cyan" aria-hidden="true" />
                <p className="text-xs font-semibold text-text">Spotify Disconnected Fallback</p>
                <p className="text-xs text-muted">
                  Queued Spotify tracks auto-resolve to matching embeddable YouTube streams via Postgres cache.
                </p>
              </div>
              <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-deck p-4">
                <Radio className="h-4 w-4 text-accent" aria-hidden="true" />
                <p className="text-xs font-semibold text-text">Error 150/101 Auto-Recovery</p>
                <p className="text-xs text-muted">
                  Blocked embeds and stalled streams are flagged per session and skipped seamlessly.
                </p>
              </div>
              <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-deck p-4">
                <EqualizerBars active />
                <p className="text-xs font-semibold text-text">0–6s Crossfade Transitions</p>
                <p className="text-xs text-muted">
                  Smooth outgoing fade-out and incoming fade-in orchestrated directly across playback adapters.
                </p>
              </div>
            </div>
          ) : null}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>{activeSlide.caption}</span>
            <div className="flex items-center gap-1.5 sm:hidden">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous studio view"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-deck text-accent"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next studio view"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-border bg-deck text-accent"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleNext}
          aria-label="Next studio view"
          className="hidden h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-accent/60 bg-deck/90 text-accent shadow-[0_0_20px_rgba(255,107,26,0.2)] transition-transform hover:scale-105 hover:border-accent sm:inline-flex"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-cyan/35 bg-deck/90 px-4 py-3 shadow-[0_0_30px_rgba(77,201,230,0.12)] backdrop-blur sm:mx-[60px]">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-text">
            EiSync v1.2 — Sonic Queue Workstation
          </p>
          <p className="text-[11px] text-muted">
            Zero-login YouTube streaming, optional Spotify SDK handoffs, and shareable session presets.
          </p>
        </div>
        <Link
          href="/deck"
          className="inline-flex min-h-10 shrink-0 items-center rounded-[2px] bg-accent px-4 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
        >
          Open Studio
        </Link>
      </div>
    </div>
  );
}
