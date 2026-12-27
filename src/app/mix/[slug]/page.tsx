import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Disc3 } from 'lucide-react';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { MixtapeViewer } from '@/components/mix/MixtapeViewer';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import { isValidMixtapeSlug } from '@/lib/api/validation';
import type { Track } from '@/types/track';

interface MixtapeRow {
  slug: string;
  title: string;
  tracks_json: Track[] | null;
  created_at: string;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidMixtapeSlug(slug) || !isDatabaseConfigured()) {
    return {
      title: 'Mixtape Not Found — EiSync',
      description: 'This shared EiSync mixtape link is unavailable.',
    };
  }

  try {
    const rows = await queryDb<{ title: string; tracks_json: Track[] | null }>(
      `SELECT title, tracks_json FROM public.shared_mixtapes WHERE slug = $1 LIMIT 1`,
      [slug],
    );
    const row = rows[0];
    if (!row) {
      return {
        title: 'Mixtape Not Found — EiSync',
        description: 'This shared EiSync mixtape does not exist or was deleted.',
      };
    }
    const trackCount = Array.isArray(row.tracks_json) ? row.tracks_json.length : 0;
    return {
      title: `${row.title} — EiSync Mixtape`,
      description: `Listen to or clone "${row.title}" (${trackCount} tracks) directly into the EiSync Studio Deck.`,
      openGraph: {
        title: `${row.title} — EiSync Mixtape`,
        description: `${trackCount} curated tracks ready to preview or clone into EiSync.`,
        type: 'music.playlist',
      },
    };
  } catch {
    return {
      title: 'Shared Mixtape — EiSync',
    };
  }
}

function MixtapeEmptyState({ heading, body }: { heading: string; body: string }) {
  return (
    <div className="flex flex-col items-center rounded-[2px] border border-dashed border-border bg-deck/90 p-10 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[2px] border border-cyan/40 bg-cyan/10 text-cyan">
        <Disc3 className="h-5 w-5" aria-hidden="true" />
      </div>
      <p className="font-mono text-[11px] tracking-widest text-accent uppercase">MIXTAPE UNAVAILABLE</p>
      <h1 className="mt-1.5 text-lg font-semibold text-text">{heading}</h1>
      <p className="mt-2 max-w-md text-xs leading-relaxed text-muted">{body}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
        <Link
          href="/deck"
          className="inline-flex min-h-10 items-center rounded-[2px] bg-accent px-4 font-mono text-xs font-semibold text-on-accent uppercase transition-opacity hover:opacity-90"
        >
          Open Studio Deck
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-10 items-center rounded-[2px] border border-border bg-control px-4 font-mono text-xs text-text transition-colors hover:border-cyan"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );
}

async function MixtapeLoader({ paramsPromise }: { paramsPromise: Promise<{ slug: string }> }) {
  const { slug } = await paramsPromise;
  if (!isValidMixtapeSlug(slug) || !isDatabaseConfigured()) {
    return (
      <MixtapeEmptyState
        heading="Invalid or unavailable mixtape link"
        body="Double-check the URL you received, or launch the Studio Deck to build and share a new mixtape."
      />
    );
  }

  let row: MixtapeRow | undefined;
  try {
    const rows = await queryDb<MixtapeRow>(
      `SELECT slug, title, tracks_json, created_at::text AS created_at
       FROM public.shared_mixtapes
       WHERE slug = $1
       LIMIT 1`,
      [slug],
    );
    row = rows[0];
  } catch {
    row = undefined;
  }

  if (!row) {
    return (
      <MixtapeEmptyState
        heading="This mixtape does not exist or was deleted"
        body="The creator may have unpublished this mixtape. You can still build your own cross-platform queue in the Studio Deck."
      />
    );
  }

  return (
    <MixtapeViewer
      slug={row.slug}
      title={row.title}
      tracks={Array.isArray(row.tracks_json) ? row.tracks_json : []}
      createdAt={row.created_at}
    />
  );
}

export default function MixtapePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <div className="flex min-h-dvh flex-col bg-transparent text-text">
      <SiteHeader activePath="/mix" />
      <main className="mx-auto flex w-full max-w-4xl min-w-0 flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-[2px] border border-border bg-deck/70" />
          }
        >
          <MixtapeLoader paramsPromise={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
