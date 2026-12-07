import Link from 'next/link';
import { AudioLines, Disc3, FileText, Sparkles } from 'lucide-react';

interface FeatureColumn {
  label: string;
  headline: string;
  description: string;
  ctaLabel: string;
  href: string;
  accent: 'orange' | 'cyan';
  Icon: typeof Disc3;
}

const FEATURE_COLUMNS: readonly FeatureColumn[] = [
  {
    label: 'Discover',
    headline: 'Free multi-genre curation',
    description:
      'Pull real vocal tracks across hip-hop, R&B, indie, pop, and rock from iTunes and Deezer at zero YouTube quota.',
    ctaLabel: 'Open Deck',
    href: '/deck',
    accent: 'cyan',
    Icon: Disc3,
  },
  {
    label: 'Steer AI',
    headline: 'Live conversational control',
    description:
      'Prompt any mood or adjust on the fly with follow-ups like faster or softer while skips refine future picks.',
    ctaLabel: 'Try Command Bar',
    href: '/deck',
    accent: 'orange',
    Icon: Sparkles,
  },
  {
    label: 'Crossfade',
    headline: 'Smooth 0–6s deck transitions',
    description:
      'Fade outgoing tracks into incoming picks automatically across embedded YouTube and connected Spotify decks.',
    ctaLabel: 'Explore Tuning',
    href: '/guide',
    accent: 'cyan',
    Icon: AudioLines,
  },
  {
    label: 'Lyrics',
    headline: 'Telemetry & taste memory',
    description:
      'Inspect live lyrics, BPM, and energy curves side by side while signed-in likes and skips persist in Postgres.',
    ctaLabel: 'Read Manual',
    href: '/guide',
    accent: 'orange',
    Icon: FileText,
  },
];

export function FeatureQuadStrip() {
  return (
    <section
      aria-label="Core studio capabilities"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {FEATURE_COLUMNS.map(({ label, headline, description, ctaLabel, href, accent, Icon }) => (
        <article
          key={label}
          className={`card-lift flex flex-col justify-between gap-4 rounded-[4px] border bg-deck/90 p-5 backdrop-blur-md ${
            accent === 'orange'
              ? 'border-accent/30 hover:border-accent/70'
              : 'border-cyan/30 hover:border-cyan/70'
          }`}
        >
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span
                className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border bg-control ${
                  accent === 'orange'
                    ? 'border-accent/50 text-accent shadow-[0_0_16px_rgba(255,107,26,0.18)]'
                    : 'border-cyan/50 text-cyan shadow-[0_0_16px_rgba(77,201,230,0.18)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="font-mono text-xs font-semibold text-text">{label}</p>
                <p className="text-xs font-medium text-muted">{headline}</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted">{description}</p>
          </div>

          <Link
            href={href}
            className={`inline-flex min-h-9 w-fit items-center rounded-[2px] border px-3 text-xs font-medium transition-colors ${
              accent === 'orange'
                ? 'border-accent/60 bg-accent/10 text-accent hover:bg-accent hover:text-on-accent'
                : 'border-cyan/60 bg-cyan/10 text-cyan hover:bg-cyan hover:text-canvas'
            }`}
          >
            {ctaLabel}
          </Link>
        </article>
      ))}
    </section>
  );
}
