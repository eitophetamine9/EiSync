'use client';

import { usePathname } from 'next/navigation';

interface AmbientSmokeProps {
  variant?: 'prominent' | 'subtle';
}

export function AmbientSmoke({ variant }: AmbientSmokeProps) {
  const pathname = usePathname();
  const resolvedVariant = variant ?? (pathname === '/' ? 'prominent' : 'subtle');
  const prominent = resolvedVariant === 'prominent';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div
        className={`smoke-layer-a absolute -left-[16%] -top-[18%] h-[88vh] w-[96vw] rounded-full blur-3xl ${
          prominent
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(77,201,230,0.34)_0%,rgba(77,201,230,0.14)_42%,transparent_74%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(77,201,230,0.16)_0%,rgba(77,201,230,0.06)_40%,transparent_72%)]'
        }`}
      />
      <div
        className={`smoke-layer-b absolute -bottom-[22%] -right-[14%] h-[90vh] w-[92vw] rounded-full blur-3xl ${
          prominent
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.24)_0%,rgba(77,201,230,0.12)_45%,transparent_76%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(77,201,230,0.12)_0%,rgba(17,19,24,0.22)_45%,transparent_74%)]'
        }`}
      />
      <div
        className={`smoke-layer-c absolute left-[14%] top-[16%] h-[68vh] w-[72vw] rounded-full blur-3xl ${
          prominent
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.20)_0%,rgba(77,201,230,0.14)_46%,transparent_76%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.08)_0%,rgba(77,201,230,0.05)_48%,transparent_75%)]'
        }`}
      />
      {prominent ? (
        <svg
          className="smoke-ribbon absolute inset-x-0 top-10 h-[560px] w-full opacity-55"
          viewBox="0 0 1440 560"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="smoke-ribbon-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ff6b1a" stopOpacity="0.18" />
              <stop offset="48%" stopColor="#4dc9e6" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#ff6b1a" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id="smoke-ribbon-orange" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ff6b1a" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#4dc9e6" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0c0d10" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M-80 260 C 180 80, 420 420, 740 210 C 1020 30, 1240 340, 1520 150 L 1520 420 C 1220 510, 960 210, 680 390 C 390 540, 160 280, -80 410 Z"
            fill="url(#smoke-ribbon-cyan)"
          />
          <path
            d="M-60 350 C 240 200, 480 490, 820 270 C 1100 90, 1310 380, 1500 260 L 1500 540 L -60 540 Z"
            fill="url(#smoke-ribbon-orange)"
          />
        </svg>
      ) : null}
      <svg
        className={`smoke-layer-b absolute inset-0 h-full w-full mix-blend-screen ${
          prominent ? 'opacity-[0.22]' : 'opacity-[0.11]'
        }`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="eisync-smoke-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency={prominent ? '0.009 0.015' : '0.012 0.018'}
            numOctaves="4"
            seed="7"
          />
          <feColorMatrix
            type="matrix"
            values="0 0 0 0 0.30  0 0 0 0 0.79  0 0 0 0 0.90  0 0 0 0.65 0"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#eisync-smoke-noise)" />
      </svg>
    </div>
  );
}
