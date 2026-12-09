'use client';

import type { ArcMode, QueuedTrack } from '@/types/queue';

interface EnergyArcChartProps {
  queue: QueuedTrack[];
  arcMode?: ArcMode;
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

const CHART_WIDTH = 520;
const CHART_HEIGHT = 112;
const PAD_X = 24;
const PAD_Y = 14;

export function EnergyArcChart({
  queue,
  arcMode = 'steady',
  selectedIndex,
}: EnergyArcChartProps) {
  const sliced = queue.slice(0, 14);
  if (sliced.length < 2) {
    return null;
  }

  const innerW = CHART_WIDTH - PAD_X * 2;
  const innerH = CHART_HEIGHT - PAD_Y * 2;

  const getX = (idx: number) =>
    PAD_X + (sliced.length <= 1 ? innerW / 2 : (idx / (sliced.length - 1)) * innerW);
  const getY = (normalized: number) =>
    PAD_Y + (1 - Math.min(1, Math.max(0, normalized))) * innerH;

  const targetPath = sliced
    .map((item, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(item.targetEnergyAtSlot)}`)
    .join(' ');

  const actualPath = sliced
    .map((item, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx)} ${getY(item.track.energy ?? 0.5)}`)
    .join(' ');

  return (
    <div className="rounded-[2px] border border-border bg-control/70 p-2.5">
      <div className="mb-1.5 flex items-center justify-between font-mono text-[10px] text-muted uppercase">
        <span>Energy Arc · {arcMode.replace('_', ' ')}</span>
        <span className="text-cyan">{sliced.length} slots</span>
      </div>
      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        className="h-28 w-full overflow-visible"
        role="img"
        aria-label="Queue energy arc trajectory"
      >
        <path
          d={targetPath}
          fill="none"
          stroke="#4DC9E6"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.7"
        />
        <path d={actualPath} fill="none" stroke="#FF6B1A" strokeWidth="2" />
        {sliced.map((item, idx) => {
          const cx = getX(idx);
          const cy = getY(item.track.energy ?? 0.5);
          const isSelected = idx === selectedIndex;
          return (
            <circle
              key={item.track.id}
              cx={cx}
              cy={cy}
              r={isSelected ? 5 : 3.5}
              fill={isSelected ? '#4DC9E6' : '#FF6B1A'}
              stroke="#0C0D10"
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
    </div>
  );
}
