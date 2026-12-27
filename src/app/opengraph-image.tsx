import { ImageResponse } from 'next/og';

export const alt = 'EiSync — Cross-Platform Audio Queue Workstation';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function HomeOpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'linear-gradient(135deg, #0C0D10 0%, #111318 55%, #090A0D 100%)',
          color: '#F2F0EC',
          padding: '60px 68px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 14, height: 14, background: '#FF6B1A' }} />
          <span style={{ fontSize: 24, letterSpacing: 5, color: '#4DC9E6', fontWeight: 700 }}>
            EISYNC STUDIO WORKSTATION
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.08 }}>
            Intent-Driven Audio Queue Workstation
          </div>
          <div style={{ fontSize: 26, color: '#8E95A2', maxWidth: 920 }}>
            Unify YouTube and Spotify into one deterministic mood, energy-arc, and BPM deck with hot cues, synced lyrics, and shareable mixtapes.
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 20 }}>
          <span style={{ color: '#FF6B1A', fontWeight: 600 }}>eisync.vercel.app</span>
          <span style={{ color: '#8E95A2' }}>v1.5.0</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
