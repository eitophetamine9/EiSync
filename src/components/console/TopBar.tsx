'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Command,
  HelpCircle,
  LogIn,
  LogOut,
  Maximize2,
  Menu,
  Settings2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Keycap } from '@/components/ui/Keycap';
import { authClient } from '@/lib/auth/client';
import type { ProviderConnectionStatus } from '@/types/player';
import type { TrackSource } from '@/types/track';

interface TopBarProps {
  userEmail: string | null;
  providerStatus: Record<TrackSource, ProviderConnectionStatus>;
  onDisconnectSpotify: () => Promise<void>;
  onOpenTour: () => void;
  onOpenZenMode?: () => void;
  onOpenCommandPalette?: () => void;
  onOpenAccountSettings?: () => void;
}

export function TopBar({
  userEmail,
  providerStatus,
  onDisconnectSpotify,
  onOpenTour,
  onOpenZenMode,
  onOpenCommandPalette,
  onOpenAccountSettings,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [showSpotifySettings, setShowSpotifySettings] = useState(false);
  const [byoSpotifyClientId, setByoSpotifyClientId] = useState('');
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMessage, setAuthMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
        setShowSpotifySettings(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, []);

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
        callbackURL: '/deck',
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

  const spotifyLoginHref = byoSpotifyClientId.trim()
    ? `/api/spotify/login?client_id=${encodeURIComponent(byoSpotifyClientId.trim())}`
    : '/api/spotify/login';

  const spotifyReady = providerStatus.spotify === 'ready';

  return (
    <header className="flex w-full min-w-0 flex-col gap-3 rounded-[2px] border border-border/80 bg-deck/75 px-3.5 py-2.5 backdrop-blur-md sm:px-4">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <Link
            href="/"
            className="inline-flex h-10 w-11 shrink-0 items-center justify-center transition-opacity hover:opacity-90"
            aria-label="Back to EiSync overview"
          >
            <Image
              src="/logo.svg"
              alt="EiSync logo"
              width={44}
              height={40}
              className="h-full w-auto object-contain"
              priority
            />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link href="/" className="text-base font-semibold tracking-tight text-text hover:text-accent sm:text-lg">
                EiSync
              </Link>
              <span className="rounded-[2px] border border-border bg-deck px-1.5 py-0.5 font-mono text-[10px] text-cyan uppercase">
                DECK
              </span>
            </div>
            <p className="truncate text-xs text-muted">
              Intent-Driven Audio Queue Workstation
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-3 xl:flex" aria-label="Quick shortcuts">
          <Keycap label="/" description="AI" />
          <Keycap label="P" description="Playlist" />
          <Keycap label="?" description="Keys" />
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          {onOpenCommandPalette ? (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              title="Open Command Palette (Ctrl+K)"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:border-cyan hover:text-text"
            >
              <Command className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
              <span>Ctrl+K</span>
            </button>
          ) : null}
          {onOpenZenMode ? (
            <button
              type="button"
              onClick={onOpenZenMode}
              title="Distraction-free Zen Mode (Z)"
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1 font-mono text-[11px] text-cyan transition-colors hover:border-cyan"
            >
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              Zen
            </button>
          ) : null}
          <button
            type="button"
            onClick={onOpenTour}
            className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1 font-mono text-[11px] text-text transition-colors hover:border-accent"
          >
            <HelpCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            Tour
          </button>

          <Link
            href="/guide"
            className="inline-flex min-h-9 items-center rounded-[2px] border border-border bg-control px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:text-text"
          >
            Manual
          </Link>

          {spotifyReady ? (
            <button
              type="button"
              onClick={() => void onDisconnectSpotify()}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-deck px-2.5 py-1.5 font-mono text-[11px] text-text transition-colors hover:border-danger"
            >
              <span className="h-2 w-2 rounded-[1px] bg-spotify" aria-hidden="true" />
              SPOTIFY READY
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowSpotifySettings((prev) => !prev)}
              aria-expanded={showSpotifySettings}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1.5 font-mono text-[11px] text-text transition-colors hover:border-muted"
            >
              <Settings2 className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
              SPOTIFY
            </button>
          )}

          {userEmail ? (
            <div className="flex items-center gap-1.5">
              {onOpenAccountSettings ? (
                <button
                  type="button"
                  onClick={onOpenAccountSettings}
                  title="Account & Data Privacy Hub"
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1.5 font-mono text-[11px] text-cyan transition-colors hover:border-cyan"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="max-w-28 truncate">{userEmail}</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Sign out"
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1.5 text-xs text-text transition-colors hover:border-muted"
              >
                <LogOut className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                {!onOpenAccountSettings ? (
                  <span className="max-w-32 truncate font-mono text-[11px]">{userEmail}</span>
                ) : (
                  <span className="font-mono text-[11px]">Sign Out</span>
                )}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthForm((prev) => !prev)}
              aria-expanded={showAuthForm}
              className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3 py-1.5 text-xs font-medium text-text transition-colors hover:border-accent"
            >
              <LogIn className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Sign In
            </button>
          )}
        </div>

        <button
          type="button"
          aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-console-menu"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-text transition-colors hover:border-accent lg:hidden"
        >
          {mobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileMenuOpen ? (
        <div
          id="mobile-console-menu"
          className="flex flex-col gap-2.5 rounded-[2px] border border-border bg-deck p-3 lg:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenTour();
                setMobileMenuOpen(false);
              }}
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 font-mono text-[11px] text-text"
            >
              <HelpCircle className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              ? Guide Tour
            </button>
            <Link
              href="/guide"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex min-h-10 items-center justify-center rounded-[2px] border border-border bg-control px-2.5 font-mono text-[11px] text-text"
            >
              Full Manual
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1.5 font-mono text-[11px] text-text">
              <span className="h-2 w-2 rounded-[1px] bg-youtube" aria-hidden="true" />
              YT READY
            </span>

            {spotifyReady ? (
              <button
                type="button"
                onClick={() => void onDisconnectSpotify()}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1.5 font-mono text-[11px] text-text"
              >
                <span className="h-2 w-2 rounded-[1px] bg-spotify" aria-hidden="true" />
                DISCONNECT SPOTIFY
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSpotifySettings((prev) => !prev)}
                className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-2.5 py-1.5 font-mono text-[11px] text-text"
              >
                <Settings2 className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
                SPOTIFY (OPTIONAL)
              </button>
            )}
          </div>

          {userEmail ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-control px-3 py-2">
              <span className="truncate font-mono text-xs text-text">{userEmail}</span>
              <div className="flex items-center gap-1.5">
                {onOpenAccountSettings ? (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAccountSettings();
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-cyan/50 bg-deck px-2.5 font-mono text-[11px] text-cyan"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Account
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-deck px-2.5 text-xs text-text"
                >
                  <LogOut className="h-3.5 w-3.5 text-muted" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowAuthForm((prev) => !prev)}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-accent px-3 text-xs font-semibold text-on-accent uppercase"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {showAuthForm ? 'Hide Sign In' : 'Sign In / Create Account'}
            </button>
          )}
        </div>
      ) : null}

      {showSpotifySettings && !spotifyReady ? (
        <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-deck p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-text">
                Optional Spotify Web Playback (Allowlisted / BYO Client ID)
              </p>
              <p className="text-[11px] text-muted">
                Public visitors play imported Spotify playlists via YouTube without connecting Spotify.
              </p>
            </div>
            <a
              href={spotifyLoginHref}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-spotify px-3 text-xs font-semibold text-on-accent transition-opacity hover:opacity-90"
            >
              Connect Spotify
            </a>
          </div>

          <div className="flex flex-col gap-1 sm:flex-row sm:items-center">
            <label htmlFor="byo-spotify-client-id" className="text-[11px] text-muted">
              BYO Client ID (optional):
            </label>
            <input
              id="byo-spotify-client-id"
              type="text"
              value={byoSpotifyClientId}
              onChange={(event) => setByoSpotifyClientId(event.target.value)}
              placeholder="Paste your Spotify App Client ID"
              className="min-h-9 flex-1 rounded-[2px] border border-border bg-control px-2.5 font-mono text-xs text-text placeholder:text-muted"
            />
          </div>
        </div>
      ) : null}

      {showAuthForm && !userEmail ? (
        <div className="flex flex-col gap-2.5 rounded-[2px] border border-border bg-deck p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`min-h-9 cursor-pointer rounded-[2px] border px-3 py-1 text-xs font-medium ${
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
                className={`min-h-9 cursor-pointer rounded-[2px] border px-3 py-1 text-xs font-medium ${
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
              className="min-h-10 cursor-pointer rounded-[2px] border border-border bg-control px-3 text-xs font-medium text-text transition-colors hover:border-accent"
            >
              Continue with Google
            </button>
          </div>

          <form onSubmit={handleEmailAuth} className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {mode === 'signup' ? (
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Display name"
                className="min-h-10 min-w-36 rounded-[2px] border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
              />
            ) : null}
            <input
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@domain.com"
              className="min-h-10 min-w-0 flex-1 rounded-[2px] border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password (8+ chars)"
              className="min-h-10 min-w-0 sm:min-w-40 rounded-[2px] border border-border bg-control px-2.5 text-xs text-text placeholder:text-muted"
            />
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 cursor-pointer rounded-[2px] bg-accent px-4 text-xs font-semibold text-on-accent"
            >
              {submitting ? 'Working…' : mode === 'signup' ? 'Create Account' : 'Sign In'}
            </button>
            {authMessage ? <span className="text-xs text-accent">{authMessage}</span> : null}
          </form>
        </div>
      ) : null}
    </header>
  );
}
