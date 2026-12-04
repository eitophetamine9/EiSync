import type { TrackSource } from '@/types/track';

interface SourceBadgeProps {
  source: TrackSource;
  compact?: boolean;
}

export function SourceBadge({ source, compact = false }: SourceBadgeProps) {
  const isSpotify = source === 'spotify';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[2px] border border-border bg-control font-mono uppercase tracking-wider text-text ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]'
      }`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-[1px] ${
          isSpotify ? 'bg-spotify' : 'bg-youtube'
        }`}
      />
      {isSpotify ? 'SPOTIFY' : 'YOUTUBE'}
    </span>
  );
}
