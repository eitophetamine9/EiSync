import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: 'Privacy Policy — EiSync',
  description:
    'Detailed Privacy Policy explaining how EiSync collects, uses, stores, protects, and deletes user data and Google OAuth information.',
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
          <p className="mt-1 font-mono text-xs text-muted">
            Effective Date: December 11, 2026 · Application: EiSync (https://eisync.vercel.app)
          </p>
        </header>

        <section className="flex flex-col gap-6 rounded-[8px] border border-border bg-deck/85 p-6 text-sm leading-relaxed text-muted">
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">1. Overview &amp; Application Purpose</h2>
            <p>
              EiSync (<code className="font-mono text-text">https://eisync.vercel.app</code>) is an
              audio-only music queue and playlist workstation that helps users organize, score, and
              stream music tracks across YouTube and Spotify. This Privacy Policy explains what data
              EiSync collects, how that data is used and safeguarded, and the choices you have to
              access, export, or delete your information.
            </p>
            <p>
              You may browse the landing page, read the operator guide, and use the Studio Deck in
              guest mode without creating an account or signing in with Google.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">2. Categories of Data We Collect</h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>
                <span className="font-medium text-text">Account &amp; Profile Data:</span> When you
                create an account via email/password or sign in with Google OAuth, we store your
                account identifier, display name, email address, and profile image URL to
                authenticate your session and associate your workspace data with your account.
              </li>
              <li>
                <span className="font-medium text-text">Music Workspace Data:</span> For signed-in
                users, we store your saved named playlists, custom vibe presets (mood, energy, and
                BPM targets), track tag overrides, listening history journal, taste feedback signals
                (likes, dislikes, early skips, completions, replays, and blocked artists), track hot
                cue timestamps, and any shareable mixtapes you explicitly publish.
              </li>
              <li>
                <span className="font-medium text-text">Guest Local Storage:</span> If you do not
                sign in, preferences, playlists, cue points, blocked artists, and appearance
                settings are stored locally in your browser&apos;s{' '}
                <code className="font-mono text-text">localStorage</code> and are not tied to a
                personal profile on our servers.
              </li>
              <li>
                <span className="font-medium text-text">Security &amp; Operational Logs:</span>{' '}
                Standard server request metadata (such as IP address for rate-limiting and bot
                protection) is processed transiently to prevent abuse and protect API quotas.
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">
              3. Google User Data &amp; Limited Use Compliance
            </h2>
            <p>
              When you choose to sign in with Google, EiSync requests the following OAuth 2.0
              scopes:
            </p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>
                <code className="font-mono text-cyan">openid</code>,{' '}
                <code className="font-mono text-cyan">email</code>, and{' '}
                <code className="font-mono text-cyan">profile</code> — used solely to authenticate
                your EiSync account and display your signed-in email in the studio header.
              </li>
              <li>
                <code className="font-mono text-cyan">
                  https://www.googleapis.com/auth/youtube.readonly
                </code>{' '}
                — used strictly in read-only mode when you explicitly import a YouTube or YouTube
                Music playlist into your EiSync crate. EiSync never modifies, uploads, or deletes
                any videos or playlists on your YouTube account.
              </li>
            </ul>
            <p>
              EiSync&apos;s use and transfer to any other app of information received from Google
              APIs will adhere to the{' '}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. Specifically:
            </p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>We never sell, rent, or trade Google user data to any third party.</li>
              <li>We never use Google user data for targeted advertising or marketing profiles.</li>
              <li>
                We do not use Google Workspace or YouTube user data to develop, improve, or train
                generalized artificial intelligence (AI) or machine learning (ML) models.
              </li>
              <li>
                We do not transfer Google user data to third parties except to our core hosting and
                database infrastructure providers (Vercel and Neon PostgreSQL) as strictly necessary
                to provide the user-facing music workspace features.
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">
              4. AI Text Intent Processing &amp; Content Safety
            </h2>
            <p>
              When you enter a text mood prompt in the AI Command Bar (for example, &ldquo;90s R&amp;B
              rainy night&rdquo;), only your sanitized text prompt and music parameters (mood tags,
              BPM range, energy level) are sent to the Google Gemini API to generate musical
              filtering parameters and song suggestions. EiSync is strictly a text-and-audio music
              queue application and does not generate, edit, or process images of any kind.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">5. Optional Spotify Integration</h2>
            <p>
              If you optionally connect a Spotify account for native Web Playback SDK streaming,
              your Spotify OAuth tokens are encrypted using AES-256-GCM and stored exclusively in
              HTTP-only browser cookies. Clicking &ldquo;Disconnect Spotify&rdquo; in the top bar
              immediately deletes those cookies.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">6. Data Security &amp; Storage</h2>
            <p>
              All traffic between your browser and EiSync is encrypted in transit using HTTPS/TLS.
              Account records, saved playlists, presets, listening history, and cue points are
              stored in Neon PostgreSQL with encrypted TLS connections (
              <code className="font-mono text-text">sslmode=verify-full</code>), parameterized SQL
              queries, and authenticated session cookies managed by Better Auth.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">
              7. Data Retention, Export, Revocation &amp; Deletion
            </h2>
            <p>
              We retain your synced workspace data only while your account remains active. You have
              full control over your data:
            </p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>
                <span className="font-medium text-text">In-App Management &amp; Export:</span> You
                can export your playlists, presets, and blocked artists as JSON at any time from the
                Insights tab, and delete individual tracks, playlists, cue points, presets, or
                listening history directly in the app.
              </li>
              <li>
                <span className="font-medium text-text">Revoke Google Access:</span> You may
                revoke EiSync&apos;s Google OAuth permissions at any time from your{' '}
                <a
                  href="https://myaccount.google.com/permissions"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan underline underline-offset-2 hover:text-accent"
                >
                  Google Account Permissions
                </a>{' '}
                page.
              </li>
              <li>
                <span className="font-medium text-text">Full Account Deletion:</span> To request
                permanent deletion of your account and all associated database records, email{' '}
                <a
                  href="mailto:santizoje0@gmail.com"
                  className="text-cyan underline underline-offset-2 hover:text-accent"
                >
                  santizoje0@gmail.com
                </a>{' '}
                from your registered email address. All records are permanently deleted within 7
                business days.
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold text-text">
              8. Children&apos;s Privacy &amp; Policy Updates
            </h2>
            <p>
              EiSync is not directed to children under the age of 13, and we do not knowingly
              collect personal information from children under 13. We may update this Privacy Policy
              periodically to reflect feature or compliance updates; the effective date at the top
              of this page indicates the latest revision.
            </p>
          </div>

          <div className="flex flex-col gap-2 border-t border-border/70 pt-4">
            <h2 className="text-base font-semibold text-text">9. Contact Information</h2>
            <p>
              Developer: John Erick Santizo · Email:{' '}
              <a
                href="mailto:santizoje0@gmail.com"
                className="text-cyan underline underline-offset-2 hover:text-accent"
              >
                santizoje0@gmail.com
              </a>{' '}
              · Also see our{' '}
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
