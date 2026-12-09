import type { Metadata } from 'next';
import Link from 'next/link';
import { FileCheck2 } from 'lucide-react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: 'Terms of Service — EiSync',
  description: 'Terms governing use of the EiSync cross-platform audio queue workstation.',
};

export default function TermsOfServicePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-text">
      <SiteHeader activePath="/terms" />

      <main className="mx-auto flex w-full max-w-4xl min-w-0 flex-1 flex-col gap-6 px-4 py-8 sm:px-6 sm:py-10">
        <header className="border-b border-border pb-5">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-accent uppercase">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            Service Agreement
          </span>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-text">Terms of Service</h1>
          <p className="mt-1 font-mono text-xs text-muted">Last updated: December 9, 2026</p>
        </header>

        <section className="flex flex-col gap-5 rounded-[8px] border border-border bg-deck/85 p-6 text-sm leading-relaxed text-muted">
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">1. Acceptance of Terms</h2>
            <p>
              By accessing or using EiSync (<code className="font-mono text-text">https://eisync.vercel.app</code>),
              you agree to be bound by these Terms of Service and our{' '}
              <Link
                href="/privacy"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                Privacy Policy
              </Link>
              .
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">
              2. Third-Party Media &amp; API Terms
            </h2>
            <p>
              EiSync is a queue curation and playback workstation that integrates with third-party
              services including YouTube API Services and the Spotify Web Playback SDK. EiSync does
              not host, download, or redistribute copyrighted audio files; all media streams
              directly from the respective official players.
            </p>
            <p>
              By using YouTube playback or playlist import features in EiSync, you also agree to be
              bound by the{' '}
              <a
                href="https://www.youtube.com/t/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                YouTube Terms of Service
              </a>{' '}
              and{' '}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                Google Privacy Policy
              </a>
              .
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">3. Acceptable Use</h2>
            <p>
              You agree not to abuse API rate limits, attempt prompt-injection or unauthorized
              access against EiSync endpoints, or publish illegal or infringing content through
              shared mixtapes. We reserve the right to rate-limit or remove abusive content.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">4. Disclaimer of Warranties</h2>
            <p>
              EiSync is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo; without
              warranties of any kind. Availability of third-party streams, lyrics, or AI curation
              may vary based on upstream provider limits and regional licensing.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">5. Contact</h2>
            <p>
              Questions about these terms may be sent to{' '}
              <a
                href="mailto:santizoje0@gmail.com"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                santizoje0@gmail.com
              </a>
              .
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
