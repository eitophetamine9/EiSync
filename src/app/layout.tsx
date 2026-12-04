import type { Metadata, Viewport } from 'next';
import { JetBrains_Mono, Space_Grotesk } from 'next/font/google';
import { AmbientSmoke } from '@/components/layout/AmbientSmoke';
import { SmoothScrollProvider } from '@/components/layout/SmoothScrollProvider';
import './globals.css';

const spaceGrotesk = Space_Grotesk({
  variable: '--font-space-grotesk',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'EiSync — Cross-Platform Audio Queue Workstation',
  description:
    'Unify YouTube and Spotify tracks into an intent-driven queue shaped by mood, energy curves, and BPM.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#080a0b',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="relative min-h-dvh bg-canvas text-text flex flex-col">
        <AmbientSmoke />
        <SmoothScrollProvider>
          <div className="relative z-10 flex min-h-dvh flex-1 flex-col">{children}</div>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
