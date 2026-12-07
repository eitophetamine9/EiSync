import Link from 'next/link';
import { ArrowRight, SlidersHorizontal, Sparkles, Unplug } from 'lucide-react';
import { HeroStageSwitcher } from '@/components/landing/HeroStageSwitcher';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { WaveDivider } from '@/components/layout/WaveDivider';
import { SonicFiligree } from '@/components/ui/SonicFiligree';

const WORKFLOW_STEPS = [
  {
    index: '01',
    title: 'Paste any playlist or search',
    detail:
      'Drop a public YouTube, YouTube Music, or Spotify playlist URL. Tracks are matched, cached, and auto-profiled for mood, energy, and BPM.',
  },
  {
    index: '02',
    title: 'State your intent or let skips steer',
    detail:
      'Type what you are doing in plain language or skip tracks early. The queue engine adapts energy curves and artist cooldowns in real time.',
  },
  {
    index: '03',
    title: 'Continuous cross-platform playback',
    detail:
      'Listen immediately in the browser via embedded YouTube playback, or link an allowlisted Spotify Premium account for native SDK handoffs.',
  },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-text">
      <SiteHeader activePath="/" />

      <main className="flex w-full min-w-0 flex-1 flex-col">
        <section
          aria-label="EiSync Sonic Stage"
          className="relative overflow-hidden border-b border-border/50 pb-6 pt-8 sm:pb-10 sm:pt-14"
        >
          <SonicFiligree
            side="left"
            className="absolute -left-10 top-6 hidden h-80 w-52 opacity-80 lg:block"
          />
          <SonicFiligree
            side="right"
            className="absolute -right-10 top-6 hidden h-80 w-52 opacity-80 lg:block"
          />

          <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-8 px-4 sm:px-6">
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
              <h1 className="text-balance text-3xl leading-[1.1] font-semibold tracking-tight text-text sm:text-5xl sm:leading-[1.06]">
                One queue for YouTube and Spotify, shaped by energy and intent.
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
                Describe any vibe or artist, curate vocal tracks at zero search quota, and shape a
                continuous playback arc with live crossfade transitions.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  href="/deck"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-accent px-5 text-xs font-semibold tracking-wide text-on-accent transition-opacity hover:opacity-90"
                >
                  Launch Studio
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/guide"
                  className="inline-flex min-h-11 items-center rounded-[2px] border border-border bg-deck/90 px-5 text-xs font-medium tracking-wide text-text transition-colors hover:border-cyan"
                >
                  How It Works
                </Link>
              </div>
            </div>

            <HeroStageSwitcher />
          </div>
          <WaveDivider className="mt-8 sm:mt-12" />
        </section>

        <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-12 px-4 py-10 sm:gap-16 sm:px-6 sm:py-14">
          <section
            aria-label="Three-step workflow"
            className="grid gap-4 md:grid-cols-3"
          >
            {WORKFLOW_STEPS.map((step) => (
              <div
                key={step.index}
                className="flex flex-col gap-2.5 rounded-[2px] border border-border bg-deck p-5"
              >
                <span className="font-mono text-xs font-semibold text-cyan">
                  {step.index}
                </span>
                <h2 className="text-base font-semibold tracking-tight text-text">
                  {step.title}
                </h2>
                <p className="text-xs leading-relaxed text-muted sm:text-sm">
                  {step.detail}
                </p>
              </div>
            ))}
          </section>

          <section
            aria-label="Playback compatibility"
            className="grid gap-4 rounded-[2px] border border-border bg-deck p-5 sm:grid-cols-3"
          >
            <div className="flex items-start gap-3">
              <Unplug className="mt-0.5 h-4 w-4 shrink-0 text-youtube" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-semibold tracking-wide text-text">
                  Instant Browser Playback
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Every visitor can search, import public playlists, and stream immediately through
                  the integrated YouTube player with no Spotify login required.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-semibold tracking-wide text-text">
                  Zero-Friction Profiling
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Imported tracks are automatically analyzed for mood, energy, and tempo so new
                  playlists slot directly into your queue arc.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <SlidersHorizontal className="mt-0.5 h-4 w-4 shrink-0 text-spotify" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-semibold tracking-wide text-text">
                  Optional Spotify Connect
                </h2>
                <p className="mt-1 text-xs text-muted">
                  Allowlisted Spotify Premium accounts—or power users with their own Client ID—can
                  enable direct Spotify Web Playback SDK handoffs.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-border bg-canvas/75 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 font-mono text-[11px] text-muted sm:px-6">
          <span>EiSync Audio Workstation</span>
          <div className="flex items-center gap-4">
            <Link href="/deck" className="hover:text-text">
              Studio
            </Link>
            <Link href="/guide" className="hover:text-text">
              Guide
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
