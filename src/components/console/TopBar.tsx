'use client';

import { useState } from 'react';
import { LogIn, LogOut, Radio } from 'lucide-react';
import { Keycap } from '@/components/ui/Keycap';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import type { ProviderConnectionStatus } from '@/types/player';
import type { TrackSource } from '@/types/track';

interface TopBarProps {
  userEmail: string | null;
  providerStatus: Record<TrackSource, ProviderConnectionStatus>;
  onDisconnectSpotify: () => Promise<void>;
}

export function TopBar({
  userEmail,
  providerStatus,
  onDisconnectSpotify,
}: TopBarProps) {
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [email, setEmail] = useState('');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const handleMagicLink = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || sending) {
      return;
    }
    setSending(true);
    setAuthMessage(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      setAuthMessage(error ? error.message : 'Magic link sent — check your inbox.');
    } catch (error) {
      setAuthMessage(
        error instanceof Error ? error.message : 'Supabase is not configured in .env.local',
      );
    } finally {
      setSending(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      window.location.reload();
    } catch {
      window.location.reload();
    }
  };

  const spotifyReady = providerStatus.spotify === 'ready';

  return (
    <header className="flex flex-col gap-3 border-b border-border pb-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded border border-border bg-deck">
            <Radio className="h-4 w-4 text-accent" aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-text">EiSync</h1>
            <p className="text-xs text-muted">
              Unified Spotify + YouTube Mood &amp; Energy Mixer
            </p>
          </div>
        </div>

        <div className="hidden flex-wrap items-center gap-3 lg:flex" aria-label="Keyboard shortcuts">
          <Keycap label="Space" description="Play/Pause" />
          <Keycap label="N" description="Next" />
          <Keycap label="J/K" description="Move" />
          <Keycap label="R" description="Re-roll" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {spotifyReady ? (
            <button
              type="button"
              onClick={() => void onDisconnectSpotify()}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded border border-border bg-deck px-2.5 py-1.5 font-mono text-[11px] text-text transition-colors hover:border-danger"
            >
              <span className="h-2 w-2 rounded-full bg-spotify" aria-hidden="true" />
              SPOTIFY READY
            </button>
          ) : (
            <a
              href="/api/spotify/login"
              className="inline-flex min-h-9 items-center gap-1.5 rounded border border-border bg-control px-2.5 py-1.5 font-mono text-[11px] text-text transition-colors hover:border-accent"
            >
              <span className="h-2 w-2 rounded-full bg-cue" aria-hidden="true" />
              CONNECT SPOTIFY
            </a>
          )}

          <span className="inline-flex min-h-9 items-center gap-1.5 rounded border border-border bg-deck px-2.5 py-1.5 font-mono text-[11px] text-text">
            <span className="h-2 w-2 rounded-full bg-youtube" aria-hidden="true" />
            YOUTUBE READY
          </span>

          {userEmail ? (
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded border border-border bg-control px-2.5 py-1.5 text-xs text-text transition-colors hover:border-muted"
            >
              <LogOut className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
              <span className="max-w-36 truncate font-mono text-[11px]">{userEmail}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthForm((prev) => !prev)}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded border border-border bg-control px-2.5 py-1.5 text-xs font-medium text-text transition-colors hover:border-accent"
            >
              <LogIn className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Sign In
            </button>
          )}
        </div>
      </div>

      {showAuthForm && !userEmail ? (
        <form
          onSubmit={handleMagicLink}
          className="flex flex-wrap items-center gap-2 rounded border border-border bg-deck p-2.5"
        >
          <label htmlFor="supabase-magic-email" className="text-xs text-muted">
            Sync presets &amp; tags via email:
          </label>
          <input
            id="supabase-magic-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@domain.com"
            className="min-h-9 min-w-56 flex-1 rounded border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
          />
          <button
            type="submit"
            disabled={sending}
            className="min-h-9 cursor-pointer rounded bg-accent px-3 text-xs font-semibold text-on-accent"
          >
            {sending ? 'Sending…' : 'Send Magic Link'}
          </button>
          {authMessage ? <span className="text-xs text-muted">{authMessage}</span> : null}
        </form>
      ) : null}
    </header>
  );
}
