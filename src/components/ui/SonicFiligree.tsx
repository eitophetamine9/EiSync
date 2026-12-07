interface SonicFiligreeProps {
  side?: 'left' | 'right';
  className?: string;
}

export function SonicFiligree({ side = 'left', className = '' }: SonicFiligreeProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 320"
      className={`pointer-events-none select-none ${side === 'right' ? '-scale-x-100' : ''} ${className}`}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`filigree-grad-${side}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ff6b1a" stopOpacity="0.82" />
          <stop offset="52%" stopColor="#4dc9e6" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#ff6b1a" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <path
        d="M12 292 C 58 260, 22 195, 76 164 C 132 132, 162 198, 120 226 C 92 244, 66 218, 84 192"
        stroke={`url(#filigree-grad-${side})`}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M26 242 C 6 172, 82 108, 152 126 C 204 140, 198 68, 146 58 C 110 50, 96 86, 126 98"
        stroke="#4dc9e6"
        strokeOpacity="0.58"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M62 288 C 118 270, 178 242, 206 184"
        stroke="#ff6b1a"
        strokeOpacity="0.48"
        strokeWidth="1.8"
        strokeDasharray="6 6"
        strokeLinecap="round"
      />
      <circle cx="152" cy="126" r="5" fill="#ff6b1a" fillOpacity="0.85" />
      <circle cx="84" cy="192" r="4" fill="#4dc9e6" fillOpacity="0.9" />
      <circle cx="126" cy="98" r="3" fill="#f2f0ec" fillOpacity="0.7" />
    </svg>
  );
}
