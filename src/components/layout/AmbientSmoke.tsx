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
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(77,201,230,0.36)_0%,rgba(77,201,230,0.16)_42%,transparent_74%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(77,201,230,0.24)_0%,rgba(77,201,230,0.09)_40%,transparent_72%)]'
        }`}
      />
      <div
        className={`smoke-layer-b absolute -bottom-[22%] -right-[14%] h-[90vh] w-[92vw] rounded-full blur-3xl ${
          prominent
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.28)_0%,rgba(77,201,230,0.14)_45%,transparent_76%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.18)_0%,rgba(77,201,230,0.09)_45%,transparent_74%)]'
        }`}
      />
      <div
        className={`smoke-layer-c absolute left-[14%] top-[16%] h-[68vh] w-[72vw] rounded-full blur-3xl ${
          prominent
            ? 'bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.22)_0%,rgba(77,201,230,0.15)_46%,transparent_76%)]'
            : 'bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.13)_0%,rgba(77,201,230,0.08)_48%,transparent_75%)]'
        }`}
      />

      <svg
        className={`smoke-ribbon absolute -left-[4%] top-[4%] h-[64vh] w-[108%] ${
          prominent ? 'opacity-95' : 'opacity-70'
        }`}
        viewBox="0 0 1440 560"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="smoke-ribbon-cyan" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff6b1a" stopOpacity="0.28" />
            <stop offset="45%" stopColor="#4dc9e6" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#ff6b1a" stopOpacity="0.30" />
          </linearGradient>
          <linearGradient id="smoke-ribbon-orange" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff6b1a" stopOpacity="0.34" />
            <stop offset="52%" stopColor="#4dc9e6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0c0d10" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-80 240 C 180 40, 410 410, 740 185 C 1020 -10, 1250 340, 1520 130 L 1520 420 C 1220 510, 960 190, 680 380 C 390 540, 160 270, -80 410 Z"
          fill="url(#smoke-ribbon-cyan)"
        />
        <path
          d="M-60 340 C 240 175, 480 480, 820 250 C 1100 65, 1310 385, 1500 245 L 1500 540 L -60 540 Z"
          fill="url(#smoke-ribbon-orange)"
        />
        <path
          d="M-80 240 C 180 40, 410 410, 740 185 C 1020 -10, 1250 340, 1520 130"
          fill="none"
          stroke="#4dc9e6"
          strokeOpacity="0.72"
          strokeWidth="2.4"
        />
        <path
          d="M-60 340 C 240 175, 480 480, 820 250 C 1100 65, 1310 385, 1500 245"
          fill="none"
          stroke="#ff6b1a"
          strokeOpacity="0.65"
          strokeWidth="2.2"
        />
      </svg>

      <svg
        className={`smoke-ribbon-counter absolute -left-[4%] bottom-[2%] h-[54vh] w-[108%] ${
          prominent ? 'opacity-85' : 'opacity-60'
        }`}
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="smoke-ribbon-lower" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4dc9e6" stopOpacity="0.30" />
            <stop offset="50%" stopColor="#ff6b1a" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#4dc9e6" stopOpacity="0.18" />
          </linearGradient>
        </defs>
        <path
          d="M-80 290 C 210 110, 520 390, 840 170 C 1110 -10, 1300 270, 1520 120 L 1520 420 L -80 420 Z"
          fill="url(#smoke-ribbon-lower)"
        />
        <path
          d="M-80 290 C 210 110, 520 390, 840 170 C 1110 -10, 1300 270, 1520 120"
          fill="none"
          stroke="#4dc9e6"
          strokeOpacity="0.48"
          strokeWidth="1.75"
        />
        <path
          d="M-40 340 C 290 195, 580 410, 910 215 C 1170 65, 1340 310, 1520 205"
          fill="none"
          stroke="#ff6b1a"
          strokeOpacity="0.42"
          strokeWidth="1.5"
        />
      </svg>

      <svg
        className={`smoke-layer-b absolute inset-0 h-full w-full mix-blend-screen ${
          prominent ? 'opacity-[0.22]' : 'opacity-[0.12]'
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
