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
    label: 'Mixtapes',
    headline: 'Crates & shareable links',
    description:
      'Organize named playlists, sort by BPM or energy, export M3U/CSV, or publish a live /mix link friends can clone in one click.',
    ctaLabel: 'Open Deck',
    href: '/deck',
    accent: 'cyan',
    Icon: Disc3,
  },
  {
    label: 'Steer AI',
    headline: 'Guardrails & DJ Flow Lock',
    description:
      'Stack conversational moods, pin queue slots, enforce ±8 BPM DJ Flow Lock, and jump anywhere instantly with Ctrl+K.',
    ctaLabel: 'Try Command Bar',
    href: '/deck',
    accent: 'orange',
    Icon: Sparkles,
  },
  {
    label: 'Precision',
    headline: 'Cue points, A-B loop & speed',
    description:
      'Drop timestamped hot cues on the scrubber, loop sections, adjust 0.75x–1.5x speed, and blend 0–6s crossfades seamlessly.',
    ctaLabel: 'Explore Tuning',
    href: '/guide',
    accent: 'cyan',
    Icon: AudioLines,
  },
  {
    label: 'Zen Lyrics',
    headline: 'Synced LRC & taste journal',
    description:
      'Follow auto-scrolling synced lyrics with click-to-seek, enter distraction-free Zen Mode (Z), and export full Markdown setlists.',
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
