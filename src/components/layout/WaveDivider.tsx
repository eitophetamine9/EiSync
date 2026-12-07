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
        viewBox="0 0 1440 72"
        preserveAspectRatio="none"
        className="h-10 w-full sm:h-14"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 44 C 190 12, 360 66, 610 38 C 860 10, 1080 62, 1440 24 L 1440 72 L 0 72 Z"
          fill="#111318"
          fillOpacity="0.92"
        />
        <path
          d="M0 44 C 190 12, 360 66, 610 38 C 860 10, 1080 62, 1440 24"
          fill="none"
          stroke="#4dc9e6"
          strokeOpacity="0.35"
          strokeWidth="1.5"
        />
        <path
          d="M0 54 C 240 28, 490 68, 760 44 C 1030 20, 1240 58, 1440 36"
          fill="none"
          stroke="#ff6b1a"
          strokeOpacity="0.28"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
