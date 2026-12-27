import { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Space_Grotesk } from 'next/font/google';
import { AmbientSmoke } from '@/components/layout/AmbientSmoke';
import { SmoothScrollProvider } from '@/components/layout/SmoothScrollProvider';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

function resolveSiteMetadataBase(): URL {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'https://eisync.vercel.app');
  return new URL(raw.replace(/\/+$/, ''));
}

export const metadata: Metadata = {
  metadataBase: resolveSiteMetadataBase(),
  title: 'EiSync — Cross-Platform Audio Queue Workstation',
  description:
    'Unify YouTube and Spotify tracks into an intent-driven queue shaped by mood, energy curves, and BPM.',
  openGraph: {
    title: 'EiSync — Cross-Platform Audio Queue Workstation',
    description:
      'Describe any vibe, curate free vocal tracks across genres, and shape one seamless deck arc.',
    type: 'website',
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0c0d10',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-type="software"
      className={`${spaceGrotesk.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-dvh bg-canvas text-text flex flex-col">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[2px] focus:border focus:border-cyan focus:bg-deck focus:px-3 focus:py-2 focus:font-mono focus:text-xs focus:text-cyan"
        >
          Skip to main content
        </a>
        <Suspense fallback={null}>
          <AmbientSmoke />
        </Suspense>
        <SmoothScrollProvider>
          <div id="main-content" className="relative z-10 flex min-h-dvh flex-1 flex-col">
            {children}
          </div>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
