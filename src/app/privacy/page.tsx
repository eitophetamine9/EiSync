import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: 'Privacy Policy — EiSync',
  description: 'How EiSync collects, uses, stores, and protects user data and Google OAuth access.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-text">
      <SiteHeader activePath="/privacy" />

      <main className="mx-auto flex w-full max-w-4xl min-w-0 flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        <header className="border-b border-border pb-5">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-cyan uppercase">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Legal &amp; Data Protection
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-text">Privacy Policy</h1>
          <p className="mt-1 font-mono text-xs text-muted">Last updated: December 9, 2026</p>
        </header>

        <section className="flex flex-col gap-5 rounded-[8px] border border-border bg-deck/85 p-6 text-sm leading-relaxed text-muted">
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">1. Information We Collect</h2>
            <p>
              EiSync can be used without creating an account. If you choose to sign in with email
              and password or Google OAuth, we collect your name, email address, and profile avatar
              to identify your account and sync your playlists, vibe presets, listening history,
              taste signals (likes, dislikes, skips, blocked artists), and track cue points.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">
              2. Google User Data &amp; YouTube API Services
            </h2>
            <p>
              When you sign in with Google, EiSync requests basic profile scopes (
              <code className="font-mono text-cyan">openid</code>,{' '}
              <code className="font-mono text-cyan">email</code>,{' '}
              <code className="font-mono text-cyan">profile</code>) and read-only YouTube access (
              <code className="font-mono text-cyan">youtube.readonly</code>) solely to let you
              import your playlists into your EiSync studio crate.
            </p>
            <p>
              EiSync&apos;s use and transfer of information received from Google APIs adheres to the{' '}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. We never sell Google user data, never use it
              for advertising, and never share it with third parties except as required to operate
              the core music playback and database storage features.
            </p>
            <p>
              You can revoke EiSync&apos;s access to your Google account at any time via your{' '}
              <a
                href="https://myaccount.google.com/permissions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                Google Account Security Permissions
              </a>
              .
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">3. Optional Spotify Integration</h2>
            <p>
              If you optionally connect Spotify, OAuth tokens are stored exclusively in encrypted
              HTTP-only cookies (AES-256-GCM) for playback handoff and search. You can disconnect
              Spotify at any time from the top bar of the Studio Deck, which immediately clears
              those cookies.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">4. Storage &amp; Data Retention</h2>
            <p>
              Account data, saved playlists, presets, listening history, cue points, and published
              shareable mixtapes are stored in Neon PostgreSQL. Guest sessions store preferences
              locally in your browser&apos;s <code className="font-mono text-text">localStorage</code>
              . You may delete saved playlists, history entries, cue points, or presets directly in
              the app at any time.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">5. Contact &amp; Deletion Requests</h2>
            <p>
              For privacy questions or full account deletion requests, email{' '}
              <a
                href="mailto:santizoje0@gmail.com"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                santizoje0@gmail.com
              </a>
              . You can also review our{' '}
              <Link href="/terms" className="text-cyan underline underline-offset-2 hover:text-accent">
                Terms of Service
              </Link>
              .
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
