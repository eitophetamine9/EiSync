import Link from 'next/link';
import { ArrowRight, Keyboard, Link2, SlidersHorizontal, Sparkles } from 'lucide-react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SonicFiligree } from '@/components/ui/SonicFiligree';

const SHORTCUTS = [
  { key: 'Ctrl+K', action: 'Open the fuzzy Studio Command Palette for tracks, playlists, and actions' },
  { key: 'Space', action: 'Toggle Play / Pause across active YouTube or Spotify deck' },
  { key: 'N', action: 'Skip to next track and log skip timing for queue adaptation' },
  { key: 'M', action: 'Mute or unmute master deck volume immediately' },
  { key: 'L', action: 'Cycle Repeat mode (Off → Queue → Track)' },
  { key: 'C', action: 'Drop a DJ Hot Cue point at the current playback position' },
  { key: 'Z', action: 'Toggle distraction-free Zen Theater Mode with synced lyrics' },
  { key: 'F / X / U', action: 'Pin selected slot across re-rolls / Remove row / Undo last queue change' },
  { key: 'J / K', action: 'Move the selected upcoming track lower or higher in the queue' },
  { key: 'R', action: 'Re-roll the unplayed queue while preserving pinned slots' },
  { key: 'P', action: 'Keep or remove the active track in your active Playlist crate' },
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
              Sign in and paste any public playlist URL into the Track Crate, or open{' '}
              <span className="text-text">Paste Tracklist</span> to resolve multi-line{' '}
              <code className="font-mono text-cyan">Artist - Title</code> lists in batch. Rename,
              duplicate, sort (BPM/Energy/Artist), export M3U/CSV, or click{' '}
              <span className="text-text">Share</span> to publish a public{' '}
              <code className="font-mono text-accent">/mix/[slug]</code> mixtape friends can clone.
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
              Inspect the collapsible <span className="text-text">Energy/BPM Arc Graph</span>, pin
              favorite queue slots (<code className="font-mono text-cyan">F</code>), undo removals (
              <code className="font-mono text-cyan">U</code>), enable{' '}
              <span className="text-text">DJ Flow Lock (±8 BPM)</span> &amp; duration/live/remix
              guardrails, set <span className="text-text">A-B Loops</span>,{' '}
              <span className="text-text">0.75x–1.5x Speed</span>,{' '}
              <span className="text-text">Hot Cue Points</span> (
              <code className="font-mono text-cyan">C</code>), synced LRC lyrics with{' '}
              <span className="text-text">Zen Mode</span> (
              <code className="font-mono text-cyan">Z</code>), or press{' '}
              <code className="font-mono text-accent">Ctrl+K</code> to command the entire deck.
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

          <article className="flex flex-col gap-3 rounded-[2px] border border-border bg-deck/80 p-5 sm:p-6">
            <h2 className="font-mono text-xs font-semibold tracking-wider text-cyan uppercase">
              5 · Queue Power, Crate Cleaner &amp; Playback Diagnostics
            </h2>
            <ul className="flex list-disc flex-col gap-2 pl-4 text-xs leading-relaxed text-muted sm:text-sm">
              <li>
                <span className="text-text">Drag-and-Drop &amp; Multi-Select:</span> Drag any row in
                Up Next (or press <code className="font-mono text-cyan">Alt+↑ / ↓</code>) to reorder
                tracks, or toggle <span className="text-text">Select</span> for bulk Save to Crate
                and bulk Remove with 1-click Undo.
              </li>
              <li>
                <span className="text-text">Crate Health &amp; Smart Cleaner:</span> The Playlist
                crate automatically flags canonical duplicates and broken/unembeddable YouTube IDs
                with 1-click <span className="text-text">Deduplicate</span> and{' '}
                <span className="text-text">Repair Links</span> actions.
              </li>
              <li>
                <span className="text-text">Crossfade Curves &amp; Diagnostics:</span> Open the
                Speed &amp; Loop popover for selectable Crossfade Curves (Off, Quick 2s, Smooth 5s,
                Club 8s) and click <span className="text-text">Diag</span> in the transport bar to
                inspect auto-recovered streams and adapter health.
              </li>
              <li>
                <span className="text-text">Account &amp; Privacy Hub:</span> Signed-in users can
                click their email badge in the top bar to view connected providers, migrate local
                guest crates, export all account data as JSON, manage published mixtapes, or delete
                their account at any time.
              </li>
            </ul>
          </article>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
