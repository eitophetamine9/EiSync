interface EqualizerBarsProps {
  active?: boolean;
  className?: string;
}

const BAR_DELAYS = ['0ms', '180ms', '340ms', '120ms'] as const;

export function EqualizerBars({ active = true, className = '' }: EqualizerBarsProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-3.5 items-end gap-[2px] ${className}`}
    >
      {BAR_DELAYS.map((delay, index) => (
        <span
          key={delay}
          style={active ? { animationDelay: delay } : undefined}
          className={`w-[2px] rounded-[1px] ${
            index % 2 === 0 ? 'bg-accent' : 'bg-cyan'
          } ${active ? 'eq-bar h-3.5' : 'h-1.5 opacity-60'}`}
        />
      ))}
    </span>
  );
}
