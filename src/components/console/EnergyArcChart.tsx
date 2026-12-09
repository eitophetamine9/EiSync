'use client';

import { useState } from 'react';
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
  onSelectIndex,
}: EnergyArcChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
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

  const activePreviewIndex = hoveredIndex ?? selectedIndex;
  const previewItem = sliced[activePreviewIndex] ?? sliced[0];

  return (
    <div className="rounded-[2px] border border-border bg-control/70 p-2.5">
      <div className="mb-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-muted uppercase">
        <span>Energy Arc · {arcMode.replace('_', ' ')}</span>
        {previewItem ? (
          <span className="truncate text-cyan">
            #{activePreviewIndex + 1} {previewItem.track.title} ·{' '}
            {previewItem.track.energy !== null
              ? `${Math.round(previewItem.track.energy * 100)}%`
              : '--'}{' '}
            · {previewItem.track.bpm ? `${Math.round(previewItem.track.bpm)} BPM` : '-- BPM'}
          </span>
        ) : null}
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
          const isHovered = idx === hoveredIndex;
          return (
            <g
              key={item.track.id}
              onMouseEnter={() => setHoveredIndex(idx)}
              onMouseLeave={() => setHoveredIndex(null)}
              onClick={() => onSelectIndex(idx)}
              className="cursor-pointer"
            >
              <circle cx={cx} cy={cy} r={10} fill="transparent" />
              <circle
                cx={cx}
                cy={cy}
                r={isSelected || isHovered ? 5.5 : 3.5}
                fill={isSelected ? '#4DC9E6' : '#FF6B1A'}
                stroke="#0C0D10"
                strokeWidth="1.5"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
