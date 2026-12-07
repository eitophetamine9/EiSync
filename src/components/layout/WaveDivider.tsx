interface WaveDividerProps {
  flip?: boolean;
  className?: string;
}

export function WaveDivider({ flip = false, className = '' }: WaveDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden leading-none ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="h-16 w-full sm:h-24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="wave-band-glow" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff6b1a" stopOpacity="0.22" />
            <stop offset="50%" stopColor="#4dc9e6" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ff6b1a" stopOpacity="0.20" />
          </linearGradient>
        </defs>
        <path
          d="M0 68 C 210 14, 420 106, 700 48 C 960 -4, 1190 96, 1440 34 L 1440 120 L 0 120 Z"
          fill="url(#wave-band-glow)"
        />
        <path
          d="M0 84 C 240 36, 480 112, 760 66 C 1030 22, 1240 94, 1440 52 L 1440 120 L 0 120 Z"
          fill="#111318"
          fillOpacity="0.94"
        />
        <path
          d="M0 68 C 210 14, 420 106, 700 48 C 960 -4, 1190 96, 1440 34"
          fill="none"
          stroke="#4dc9e6"
          strokeOpacity="0.58"
          strokeWidth="2"
        />
        <path
          d="M0 84 C 240 36, 480 112, 760 66 C 1030 22, 1240 94, 1440 52"
          fill="none"
          stroke="#ff6b1a"
          strokeOpacity="0.52"
          strokeWidth="1.75"
        />
      </svg>
    </div>
  );
}
