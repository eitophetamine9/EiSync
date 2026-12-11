import Link from 'next/link';
import { ArrowRight, SlidersHorizontal, Sparkles, Unplug } from 'lucide-react';
import { FeatureQuadStrip } from '@/components/landing/FeatureQuadStrip';
import { HeroStageSwitcher } from '@/components/landing/HeroStageSwitcher';
import { VinylMedallion } from '@/components/landing/VinylMedallion';
import { SiteFooter } from '@/components/layout/SiteFooter';

const QUICK_VIBE_CHIPS = [
  { label: '90s R&B Rainy Night', query: '90s R&B rainy night vocals&moods=Late-Night,Drive&energy=0.45' },
  { label: '2 AM Coding', query: '2am coding focus ambient&moods=Focus,Late-Night&energy=0.42' },
  { label: 'Late Drive Synth', query: 'night drive synthwave vocal&moods=Drive,Upbeat&energy=0.66' },
  { label: 'Indie Acoustic', query: 'melancholic indie folk acoustic&moods=Chill,Melancholic&energy=0.38' },
] as const;
import { SiteHeader } from '@/components/layout/SiteHeader';
import { WaveDivider } from '@/components/layout/WaveDivider';
import { SonicFiligree } from '@/components/ui/SonicFiligree';

export default function LandingPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-text">
      <SiteHeader activePath="/" />

      <main className="flex w-full min-w-0 flex-1 flex-col">
        <section
          aria-label="EiSync Sonic Stage"
          className="relative overflow-hidden border-b border-border/50 pb-4 pt-6 sm:pb-8 sm:pt-12"
        >
          <SonicFiligree
            side="left"
            className="absolute -left-10 top-6 hidden h-80 w-52 opacity-80 lg:block"
          />
          <SonicFiligree
            side="right"
            className="absolute -right-10 top-6 hidden h-80 w-52 opacity-80 lg:block"
          />

          <div className="stage-enter mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-8 px-4 sm:px-6">
            <div className="mx-auto flex max-w-3xl flex-col items-center gap-4 text-center">
              <VinylMedallion />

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
                  className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-accent px-5 text-xs font-semibold tracking-wide text-on-accent shadow-[0_0_24px_rgba(255,107,26,0.28)] transition-opacity hover:opacity-90"
                >
                  Start Listening
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>

                <Link
                  href="/guide"
                  className="inline-flex min-h-11 items-center rounded-[2px] border border-border bg-deck/90 px-5 text-xs font-medium tracking-wide text-text transition-colors hover:border-cyan"
                >
                  How It Works
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {QUICK_VIBE_CHIPS.map((chip) => (
                  <Link
                    key={chip.label}
                    href={`/deck?vibe=${chip.query}`}
                    className="rounded-full border border-border/80 bg-deck/80 px-3 py-1 font-mono text-[11px] text-cyan transition-colors hover:border-cyan hover:bg-cyan/10"
                  >
                    {chip.label}
                  </Link>
                ))}
              </div>
            </div>

            <HeroStageSwitcher />
          </div>
          <WaveDivider className="mt-8 sm:mt-12" />
        </section>

        <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col gap-12 px-4 py-10 sm:gap-16 sm:px-6 sm:py-14">
          <FeatureQuadStrip />

          <section
            aria-label="Session signal pipeline"
            className="grid gap-6 rounded-[4px] border border-border bg-deck/90 p-6 lg:grid-cols-12"
          >
            <div className="flex flex-col justify-between gap-4 lg:col-span-5">
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-semibold tracking-tight text-text">
                  Built for uninterrupted sessions without quota walls
                </h2>
                <p className="text-xs leading-relaxed text-muted sm:text-sm">
                  Every vibe prompt curates studio tracks through zero-quota music catalogs first,
                  checks Neon Postgres cache in milliseconds, and resolves playback streams only when
                  queued tracks reach the deck.
                </p>
              </div>
              <Link
                href="/deck"
                className="inline-flex min-h-10 w-fit items-center gap-2 rounded-[2px] border border-border bg-control px-4 text-xs font-medium text-text transition-colors hover:border-accent hover:text-accent"
              >
                Open Live Studio
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
              <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-control p-4">
                <Unplug className="h-4 w-4 text-youtube" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-text">Instant YouTube Audio</h3>
                <p className="text-xs leading-relaxed text-muted">
                  Automatic Error 150/101 recovery and lazy resolution keep playback moving cleanly.
                </p>
              </div>

              <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-control p-4">
                <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-text">Postgres Taste Memory</h3>
                <p className="text-xs leading-relaxed text-muted">
                  Likes, dislikes, and early skips shape your queue order across signed-in sessions.
                </p>
              </div>

              <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-control p-4">
                <SlidersHorizontal className="h-4 w-4 text-spotify" aria-hidden="true" />
                <h3 className="text-xs font-semibold text-text">Optional Spotify SDK</h3>
                <p className="text-xs leading-relaxed text-muted">
                  Connect Spotify Premium or bring your own Client ID for direct deck handoffs.
                </p>
              </div>
            </div>
          </section>

          <section
            aria-label="About EiSync and Google API Data Transparency"
            className="flex flex-col gap-4 rounded-[4px] border border-border/80 bg-deck/80 p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
              <h2 className="text-base font-semibold tracking-tight text-text">
                About EiSync &amp; Data Transparency
              </h2>
              <div className="flex items-center gap-4 font-mono text-xs">
                <Link
                  href="/privacy"
                  className="text-cyan underline underline-offset-4 hover:text-accent"
                >
                  Privacy Policy
                </Link>
                <Link
                  href="/terms"
                  className="text-cyan underline underline-offset-4 hover:text-accent"
                >
                  Terms of Service
                </Link>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              EiSync is an audio-only music queue and playlist management web application designed
              for listeners who want to organize and play songs across YouTube and Spotify in a
              single continuous session. Guests can use the Studio Deck without signing in.
            </p>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              If you optionally sign in with Google, EiSync uses basic profile information (name,
              email, avatar) to sync your saved playlists, vibe presets, cue points, and listening
              history, and requests read-only YouTube access solely so you can import your own
              YouTube playlists into your queue. EiSync strictly processes text and music metadata
              only, never generates or modifies images, and complies with the Google API Services
              User Data Policy (Limited Use).
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
