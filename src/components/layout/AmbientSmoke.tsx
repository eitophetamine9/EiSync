export function AmbientSmoke() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="smoke-layer-a absolute -left-[18%] -top-[18%] h-[85vh] w-[95vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(15,164,175,0.34)_0%,rgba(2,73,80,0.22)_38%,transparent_72%)] blur-3xl" />
      <div className="smoke-layer-b absolute -bottom-[20%] -right-[15%] h-[85vh] w-[90vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(2,73,80,0.42)_0%,rgba(15,164,175,0.18)_42%,transparent_74%)] blur-3xl" />
      <div className="smoke-layer-c absolute left-[15%] top-[24%] h-[65vh] w-[70vw] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,77,0,0.10)_0%,rgba(15,164,175,0.14)_45%,transparent_75%)] blur-3xl" />
      <svg
        className="smoke-layer-b absolute inset-0 h-full w-full opacity-[0.16] mix-blend-screen"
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
            values="0 0 0 0 0.06  0 0 0 0 0.64  0 0 0 0 0.69  0 0 0 0.7 0"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#eisync-smoke-noise)" />
      </svg>
    </div>
  );
}
