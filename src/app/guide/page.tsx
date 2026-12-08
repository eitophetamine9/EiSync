import Link from 'next/link';
import { ArrowRight, Keyboard, Link2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SonicFiligree } from '@/components/ui/SonicFiligree';

const SHORTCUTS = [
  { key: 'Space', action: 'Toggle Play / Pause across active YouTube or Spotify deck' },
  { key: 'N', action: 'Skip to next track and log skip timing for queue adaptation' },
  { key: 'J', action: 'Move the selected upcoming track one slot lower in the queue' },
  { key: 'K', action: 'Move the selected upcoming track one slot higher in the queue' },
  { key: 'R', action: 'Re-roll the unplayed queue using current intent and behavior signals' },
  { key: 'P', action: 'Keep or remove the active track in your Saved Playlist' },
  { key: '/', action: 'Focus the AI Command Bar immediately from anywhere on the deck' },
  { key: '?', action: 'Toggle the quick keyboard shortcut reference overlay' },
] as const;

export default function GuidePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-text">
      <SiteHeader activePath="/guide" />

      <main className="relative mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col gap-8 px-4 py-8 sm:gap-10 sm:px-6 sm:py-10">
        <SonicFiligree
          side="right"
          className="pointer-events-none absolute -right-14 top-4 hidden h-64 w-44 opacity-45 lg:block"
        />
        <header className="relative flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-text">
              How EiSync Works
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted">
              A concise reference for importing playlists, steering the AI session engine, and
              operating the mixing deck from your keyboard.
            </p>
          </div>

          <Link
            href="/deck"
            className="inline-flex min-h-11 items-center gap-2 rounded-[2px] bg-accent px-5 text-xs font-semibold tracking-wide text-on-accent uppercase transition-opacity hover:opacity-90"
          >
            Launch Studio
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </header>

        <section className="grid gap-5 md:grid-cols-2">
          <article className="flex flex-col gap-3 rounded-[2px] border border-border bg-deck p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-accent">
              <Link2 className="h-4 w-4" aria-hidden="true" />
              <span>01 / IMPORTING PLAYLISTS</span>
            </div>
            <h2 className="text-base font-semibold text-text">
              YouTube, YouTube Music &amp; Public Spotify URLs
            </h2>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              Sign in and paste any public playlist URL into the Track Crate. YouTube playlists load
              directly, while public Spotify playlist links are matched against YouTube video IDs
              and cached in Postgres.
            </p>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              On import, EiSync automatically profiles missing mood tags, energy (0.00–1.00), and
              BPM so new tracks participate in queue scoring immediately.
            </p>
          </article>

          <article className="flex flex-col gap-3 rounded-[2px] border border-border bg-deck p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-accent">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>02 / AI AUTOPILOT VS. MANUAL FADERS</span>
            </div>
            <h2 className="text-base font-semibold text-text">
              Natural-Language Intent &amp; Implicit Skip Adaptation
            </h2>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              Type a session prompt in the AI Command Bar such as &ldquo;90s R&amp;B&rdquo;, then
              click <span className="text-text">Layer Mood</span> or one-click modifiers
              (&ldquo;+ Slower&rdquo;, &ldquo;+ Darker&rdquo;, &ldquo;+ Acoustic&rdquo;) to stack
              multiple contexts on top of your active query. Remove any chip to re-curate instantly.
            </p>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              Like or dislike tracks directly in the queue, save tracks into your Playlist tab
              with <code className="font-mono text-accent">P</code>, inspect Lyrics &amp;
              Telemetry, and switch 1-click DJ Tone Characters or 0–6s Crossfade inside Tuning.
              Skipping under 20s automatically nudges energy away from skipped styles, signed-in
              taste signals persist across sessions, and Share Vibe copies a `/deck?vibe=...` link
              while History lets you replay past tracks.
            </p>
          </article>

          <article className="flex flex-col gap-3 rounded-[2px] border border-border bg-deck p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-accent">
              <Keyboard className="h-4 w-4" aria-hidden="true" />
              <span>03 / KEYBOARD SHORTCUTS</span>
            </div>
            <h2 className="text-base font-semibold text-text">
              Hands-On Console Controls
            </h2>
            <ul className="flex flex-col gap-2 pt-1">
              {SHORTCUTS.map((item) => (
                <li
                  key={item.key}
                  className="flex items-start gap-3 border-b border-border pb-2 last:border-b-0 last:pb-0"
                >
                  <kbd className="min-w-14 shrink-0 rounded-[2px] border border-border bg-control px-2 py-0.5 text-center font-mono text-[11px] font-semibold text-accent">
                    {item.key}
                  </kbd>
                  <span className="text-xs text-muted">{item.action}</span>
                </li>
              ))}
            </ul>
          </article>

          <article className="flex flex-col gap-3 rounded-[2px] border border-border bg-deck p-5">
            <div className="flex items-center gap-2 font-mono text-xs text-accent">
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>04 / CONNECTING SPOTIFY (OPTIONAL)</span>
            </div>
            <h2 className="text-base font-semibold text-text">
              Native Spotify Web Playback SDK
            </h2>
            <p className="text-xs leading-relaxed text-muted sm:text-sm">
              General visitors play tracks through YouTube for free with no login required. To
              enable native Spotify playback and search alongside YouTube:
            </p>
            <ol className="flex list-decimal flex-col gap-1.5 pl-4 text-xs leading-relaxed text-muted sm:text-sm">
              <li>
                Ensure you have a <span className="text-text">Spotify Premium</span> account
                (required by Spotify for browser Web Playback SDK streaming).
              </li>
              <li>
                Open <span className="text-text">Sources &amp; Tuning → Sources</span> in the
                Studio and click <span className="text-text">Connect Spotify</span>.
              </li>
              <li>
                Optional (BYO Client ID): Create a free app in the Spotify Developer Dashboard, add{' '}
                <code className="font-mono text-accent">/api/spotify/callback</code> as a Redirect
                URI, paste your Client ID into Sources, and connect.
              </li>
            </ol>
          </article>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
