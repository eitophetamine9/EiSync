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

export const metadata: Metadata = {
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
        <Suspense fallback={null}>
          <AmbientSmoke />
        </Suspense>
        <SmoothScrollProvider>
          <div className="relative z-10 flex min-h-dvh flex-1 flex-col">{children}</div>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
