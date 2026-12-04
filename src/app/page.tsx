import Link from 'next/link';
import { ArrowRight, SlidersHorizontal, Sparkles, Unplug } from 'lucide-react';
import { LandingQueuePreview } from '@/components/landing/LandingQueuePreview';
import { SiteHeader } from '@/components/layout/SiteHeader';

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

      <main className="mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-10 px-4 py-6 sm:gap-16 sm:px-6 sm:py-14">
        <section
          aria-label="EiSync Studio Overview"
          className="grid w-full min-w-0 items-start gap-8 lg:grid-cols-12 lg:gap-10"
        >
          <div className="flex min-w-0 flex-col gap-5 sm:gap-6 lg:col-span-6">
            <div className="inline-flex w-fit max-w-full items-center gap-2 rounded-[2px] border border-border bg-deck px-2.5 py-1 font-mono text-[10px] tracking-wider text-muted uppercase sm:text-[11px]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-[1px] bg-cyan" aria-hidden="true" />
              <span className="truncate">Cross-Platform Queue Workstation</span>
            </div>

            <h1 className="text-balance text-2xl leading-[1.12] font-semibold tracking-tight text-text sm:text-5xl sm:leading-[1.08]">
              One queue for YouTube and Spotify, shaped by energy and intent.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              EiSync merges tracks across platforms into a single deterministic playback arc.
              Describe your session, import any public playlist, and inspect why every next track
              earned its slot.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/deck"
                className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-accent px-5 text-xs font-semibold tracking-wide text-on-accent uppercase transition-opacity hover:opacity-90"
              >
                Launch Studio
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>

              <Link
                href="/guide"
                className="inline-flex min-h-11 items-center rounded-[2px] border border-border bg-deck px-5 text-xs font-medium tracking-wide text-text uppercase transition-colors hover:border-muted"
              >
                How It Works
              </Link>
            </div>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <LandingQueuePreview />
          </div>
        </section>

        <section
          aria-label="Three-step workflow"
          className="grid gap-4 border-t border-border pt-10 md:grid-cols-3"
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
              <h2 className="text-xs font-semibold uppercase tracking-wide text-text">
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
              <h2 className="text-xs font-semibold uppercase tracking-wide text-text">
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
              <h2 className="text-xs font-semibold uppercase tracking-wide text-text">
                Optional Spotify Connect
              </h2>
              <p className="mt-1 text-xs text-muted">
                Allowlisted Spotify Premium accounts—or power users with their own Client ID—can
                enable direct Spotify Web Playback SDK handoffs.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-canvas/75 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 font-mono text-[11px] text-muted sm:px-6">
          <span>EISYNC AUDIO WORKSTATION</span>
          <div className="flex items-center gap-4">
            <Link href="/deck" className="hover:text-text">
              STUDIO
            </Link>
            <Link href="/guide" className="hover:text-text">
              GUIDE
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
