'use client';

interface SonicWaveVisualizerProps {
  active: boolean;
  bpm: number | null;
  energy: number | null;
}

const BAR_WEIGHTS = [0.35, 0.72, 0.52, 0.95, 0.64, 0.88, 0.44, 0.78, 0.92, 0.56, 0.68, 0.4];

export function SonicWaveVisualizer({ active, bpm, energy }: SonicWaveVisualizerProps) {
  const safeBpm = bpm && bpm >= 50 && bpm <= 200 ? bpm : 112;
  const safeEnergy = energy !== null ? Math.min(1, Math.max(0.15, energy)) : 0.55;
  const beatMs = Math.round(60_000 / safeBpm);

  return (
    <div
      aria-hidden="true"
      className="flex h-6 items-end gap-[3px] overflow-hidden rounded-[2px] border border-border/70 bg-canvas/70 px-2 py-1"
    >
      {BAR_WEIGHTS.map((weight, index) => {
        const heightPct = Math.round(25 + weight * safeEnergy * 75);
        return (
          <span
            key={index}
            style={{
              height: active ? `${heightPct}%` : '22%',
              animationDuration: active ? `${Math.max(420, beatMs)}ms` : undefined,
              animationDelay: active ? `${(index % 4) * 90}ms` : undefined,
            }}
            className={`w-[3px] rounded-full transition-all ${
              index % 3 === 0 ? 'bg-accent' : 'bg-cyan'
            } ${active ? 'eq-bar opacity-90' : 'opacity-40'}`}
          />
        );
      })}
    </div>
  );
}
