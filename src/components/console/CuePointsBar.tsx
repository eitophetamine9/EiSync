'use client';

import { useState } from 'react';
import { BookmarkPlus, Flag, X } from 'lucide-react';
import { formatCueTimestamp } from '@/lib/cueStore';
import type { TrackCuePoint } from '@/types/track';

interface CuePointsBarProps {
  cues: TrackCuePoint[];
  progressMs: number;
  onAddCue: (positionMs: number, label: string) => void;
  onJumpCue: (positionMs: number) => void;
  onDeleteCue: (cueId: string) => void;
}

export function CuePointsBar({
  cues,
  progressMs,
  onAddCue,
  onJumpCue,
  onDeleteCue,
}: CuePointsBarProps) {
  const [label, setLabel] = useState('');

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onAddCue(progressMs, label.trim() || `Cue ${cues.length + 1}`);
    setLabel('');
  };

  return (
    <div className="flex flex-col gap-2 rounded-[2px] border border-border bg-control/70 p-2.5">
      <div className="flex items-center justify-between font-mono text-[10px] text-muted uppercase">
        <span className="inline-flex items-center gap-1.5">
          <Flag className="h-3 w-3 text-accent" aria-hidden="true" />
          Hot Cues ({cues.length})
        </span>
        <span className="text-cyan tabular-nums">@ {formatCueTimestamp(progressMs)}</span>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-1.5">
        <input
          type="text"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Label cue (e.g. Drop, Chorus)"
          maxLength={40}
          className="min-h-8 min-w-0 flex-1 rounded-[2px] border border-border bg-deck px-2 font-mono text-[11px] text-text placeholder:text-muted focus:border-cyan focus:outline-none"
        />
        <button
          type="submit"
          title="Drop cue at current timestamp (C)"
          className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-accent/60 bg-accent/15 px-2.5 font-mono text-[10px] font-semibold text-accent transition-colors hover:bg-accent hover:text-on-accent"
        >
          <BookmarkPlus className="h-3 w-3" aria-hidden="true" />
          Drop
        </button>
      </form>

      {cues.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {cues.map((cue) => (
            <span
              key={cue.id}
              className="inline-flex items-center overflow-hidden rounded-[2px] border border-cyan/40 bg-deck font-mono text-[10px]"
            >
              <button
                type="button"
                onClick={() => onJumpCue(cue.positionMs)}
                className="cursor-pointer px-2 py-1 text-cyan transition-colors hover:bg-cyan/15"
              >
                {formatCueTimestamp(cue.positionMs)} · {cue.label}
              </button>
              <button
                type="button"
                aria-label={`Delete cue ${cue.label}`}
                onClick={() => onDeleteCue(cue.id)}
                className="cursor-pointer border-l border-border px-1.5 py-1 text-muted transition-colors hover:text-accent"
              >
                <X className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
