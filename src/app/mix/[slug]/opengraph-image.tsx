import { ImageResponse } from 'next/og';
import { isDatabaseConfigured, queryDb } from '@/lib/db/pool';
import { isValidMixtapeSlug } from '@/lib/api/validation';
import type { Track } from '@/types/track';

export const alt = 'EiSync Shared Mixtape';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default async function MixtapeOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let title = 'EiSync Shared Mixtape';
  let trackCount = 0;
  let previewLines: string[] = [];

  if (isValidMixtapeSlug(slug) && isDatabaseConfigured()) {
    try {
      const rows = await queryDb<{ title: string; tracks_json: Track[] | null }>(
        `SELECT title, tracks_json FROM public.shared_mixtapes WHERE slug = $1 LIMIT 1`,
        [slug],
      );
      const row = rows[0];
      if (row) {
        title = row.title;
        const tracks = Array.isArray(row.tracks_json) ? row.tracks_json : [];
        trackCount = tracks.length;
        previewLines = tracks.slice(0, 4).map((t, i) => `${i + 1}. ${t.artist} — ${t.title}`);
      }
    } catch {
      void 0;
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #0C0D10 0%, #111318 60%, #090A0D 100%)',
          color: '#F2F0EC',
          padding: '56px 64px',
          border: '2px solid #1F2228',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontSize: 22, letterSpacing: 4, color: '#4DC9E6', fontWeight: 700 }}>
            EISYNC · SHARED MIXTAPE
          </div>
          <div
            style={{
              fontSize: 18,
              color: '#FF6B1A',
              border: '1px solid #FF6B1A',
              padding: '6px 14px',
            }}
          >
            {trackCount} TRACKS
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.1 }}>{title}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, color: '#8E95A2', fontSize: 22 }}>
            {previewLines.length > 0 ? (
              previewLines.map((line) => <div key={line}>{line}</div>)
            ) : (
              <div>Clone directly into EiSync Studio Deck</div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, color: '#8E95A2' }}>
          <span>eisync.vercel.app</span>
          <span style={{ color: '#4DC9E6' }}>Cross-Platform Audio Queue Workstation</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
