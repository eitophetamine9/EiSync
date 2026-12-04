export function AmbientSmoke() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="smoke-layer-a absolute -left-[18%] -top-[18%] h-[85vh] w-[95vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(77,201,230,0.22)_0%,rgba(77,201,230,0.08)_40%,transparent_72%)] blur-3xl" />
      <div className="smoke-layer-b absolute -bottom-[20%] -right-[15%] h-[85vh] w-[90vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(77,201,230,0.16)_0%,rgba(17,19,24,0.25)_45%,transparent_74%)] blur-3xl" />
      <div className="smoke-layer-c absolute left-[18%] top-[24%] h-[60vh] w-[65vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,107,26,0.10)_0%,rgba(77,201,230,0.06)_48%,transparent_75%)] blur-3xl" />
      <svg
        className="smoke-layer-b absolute inset-0 h-full w-full opacity-[0.14] mix-blend-screen"
        xmlns="http://www.w3.org/2000/svg"
      >
        <filter id="eisync-smoke-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.018"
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
