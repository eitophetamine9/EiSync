'use client';

import { useState } from 'react';
import { LogIn, LogOut, Radio } from 'lucide-react';
import { Keycap } from '@/components/ui/Keycap';
import { authClient } from '@/lib/auth/client';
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
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleEmailAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email.trim() || !password || submitting) {
      return;
    }
    setSubmitting(true);
    setAuthMessage(null);

    try {
      if (mode === 'signup') {
        const result = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.trim().split('@')[0] || 'Listener',
        });
        if (result.error) {
          setAuthMessage(result.error.message ?? 'Sign-up failed');
          return;
        }
      } else {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (result.error) {
          setAuthMessage(result.error.message ?? 'Invalid credentials');
          return;
        }
      }
      window.location.reload();
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthMessage(null);
    try {
      await authClient.signIn.social({
        provider: 'google',
        callbackURL: '/',
      });
    } catch (error) {
      setAuthMessage(error instanceof Error ? error.message : 'Google sign-in unavailable');
    }
  };

  const handleSignOut = async () => {
    try {
      await authClient.signOut();
    } finally {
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
              className="inline-flex min-h-9 items-center gap-1.5 rounded border border-border bg-control px-2.5 py-1.5 font-mono text-[11px] text-text transition-colors hover:border-muted"
              title="Optional: Connect allowlisted Spotify Premium account"
            >
              <span className="h-2 w-2 rounded-full bg-cue" aria-hidden="true" />
              SPOTIFY (OPTIONAL)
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
        <div className="flex flex-col gap-2 rounded border border-border bg-deck p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-medium ${
                  mode === 'signin'
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border bg-control text-muted'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`cursor-pointer rounded border px-2.5 py-1 text-xs font-medium ${
                  mode === 'signup'
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-border bg-control text-muted'
                }`}
              >
                Create Account
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleGoogleSignIn()}
              className="min-h-9 cursor-pointer rounded border border-border bg-control px-3 text-xs font-medium text-text transition-colors hover:border-accent"
            >
              Continue with Google
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="flex flex-wrap items-center gap-2">
            {mode === 'signup' ? (
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Display name"
                className="min-h-9 min-w-36 rounded border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
              />
            ) : null}
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@domain.com"
              className="min-h-9 min-w-48 flex-1 rounded border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password (8+ chars)"
              className="min-h-9 min-w-40 rounded border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-9 cursor-pointer rounded bg-accent px-3 text-xs font-semibold text-on-accent"
            >
              {submitting ? 'Working…' : mode === 'signup' ? 'Create Account' : 'Sign In'}
            </button>
            {authMessage ? <span className="text-xs text-cue">{authMessage}</span> : null}
          </form>
        </div>
      ) : null}
    </header>
  );
}
