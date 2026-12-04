import { getAuthenticatedUser } from '@/lib/supabase/server';

export default async function HomePage() {
  const user = await getAuthenticatedUser();

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text">EiSync</h1>
          <p className="text-sm text-muted">
            Cross-platform mood, energy, and BPM queue mixer
          </p>
        </div>
        <div className="flex items-center gap-3 font-mono text-xs">
          <span className="rounded border border-border bg-deck px-2.5 py-1.5 text-muted">
            {user ? `USER: ${user.email ?? user.id.slice(0, 8)}` : 'SESSION: GUEST'}
          </span>
          <a
            href="/api/spotify/login"
            className="rounded border border-border bg-control px-3 py-1.5 font-medium text-text transition-colors hover:border-accent"
          >
            Connect Spotify
          </a>
        </div>
      </header>

      <section
        aria-label="Phase 1 Foundation Status"
        className="grid gap-4 md:grid-cols-3"
      >
        <div className="rounded-lg border border-border bg-deck p-4">
          <h2 className="text-sm font-medium text-text">Supabase Schema</h2>
          <p className="mt-1 font-mono text-xs text-accent">READY • 0001_initial_schema.sql</p>
          <p className="mt-2 text-xs text-muted">
            profiles, tracks_cache, user_track_tags, vibe_presets with RLS and GIN indexes.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-deck p-4">
          <h2 className="text-sm font-medium text-text">Provider &amp; Auth Layer</h2>
          <p className="mt-1 font-mono text-xs text-accent">READY • Spotify OAuth + @supabase/ssr</p>
          <p className="mt-2 text-xs text-muted">
            Normalized Track interface, MediaProvider port, and encrypted HTTP-only token refresh.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-deck p-4">
          <h2 className="text-sm font-medium text-text">Queue Engine</h2>
          <p className="mt-1 font-mono text-xs text-accent">READY • steady / ramp_up / wind_down</p>
          <p className="mt-2 text-xs text-muted">
            Deterministic mood, energy, BPM scoring with artist cooldown and match reasons.
          </p>
        </div>
      </section>
    </main>
  );
}
