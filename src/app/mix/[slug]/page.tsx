import { Suspense } from 'react';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { MixtapeViewer } from '@/components/mix/MixtapeViewer';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import { isValidMixtapeSlug } from '@/lib/playlistUtils';
import type { Track } from '@/types/track';

interface MixtapeRow {
  slug: string;
  title: string;
  tracks_json: Track[] | null;
  created_at: string;
}

async function MixtapeLoader({ paramsPromise }: { paramsPromise: Promise<{ slug: string }> }) {
  const { slug } = await paramsPromise;
  if (!isValidMixtapeSlug(slug) || !isDatabaseConfigured()) {
    return (
      <div className="rounded-[2px] border border-dashed border-border bg-deck p-8 text-center">
        <p className="text-sm font-medium text-text">Mixtape link not found.</p>
        <Link
          href="/deck"
          className="mt-4 inline-flex min-h-10 items-center rounded-[2px] bg-accent px-4 font-mono text-xs font-semibold text-on-accent uppercase"
        >
          Open Studio Deck
        </Link>
      </div>
    );
  }

  let row: MixtapeRow | undefined;
  try {
    const rows = await queryDb<MixtapeRow>(
      `SELECT slug, title, tracks_json, created_at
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
      <div className="rounded-[2px] border border-dashed border-border bg-deck p-8 text-center">
        <p className="text-sm font-medium text-text">This mixtape does not exist or was removed.</p>
        <Link
          href="/deck"
          className="mt-4 inline-flex min-h-10 items-center rounded-[2px] bg-accent px-4 font-mono text-xs font-semibold text-on-accent uppercase"
        >
          Open Studio Deck
        </Link>
      </div>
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
      <SiteHeader activePath="/deck" />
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
