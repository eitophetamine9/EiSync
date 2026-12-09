'use client';

import { AudioLines, Bookmark, Disc3, Moon, Radio, SlidersHorizontal } from 'lucide-react';
import { DJ_TONE_PROFILES } from '@/lib/djToneProfiles';
import { formatSleepCountdown } from '@/lib/player/useSleepTimer';
import type { SleepTimerState } from '@/types/player';
import type { QueueConfig } from '@/types/queue';

export type DeckSideTab = 'sources' | 'tuning' | 'playlist' | 'lyrics' | 'insights';

interface SessionStatusStripProps {
  config: QueueConfig;
  crossfadeSeconds: number;
  savedCount: number;
  activeTab: DeckSideTab;
  sleepState?: SleepTimerState;
  radioAutoplay?: boolean;
  onToggleRadioAutoplay?: () => void;
  onCancelSleepTimer?: () => void;
  onJumpToTab: (tab: DeckSideTab) => void;
}

export function SessionStatusStrip({
  config,
  crossfadeSeconds,
  savedCount,
  activeTab,
  sleepState,
  radioAutoplay = true,
  onToggleRadioAutoplay,
  onCancelSleepTimer,
  onJumpToTab,
}: SessionStatusStripProps) {
  const matchedTone = DJ_TONE_PROFILES.find(
    (profile) =>
      Math.abs(config.targetEnergy - profile.targetEnergy) <= 0.04 &&
      config.arcMode === profile.arcMode,
  );

  return (
    <div
      aria-label="Active session controls summary"
      className="flex flex-wrap items-center gap-1.5 rounded-[8px] border border-border/80 bg-deck/75 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-md sm:gap-2 sm:px-3.5"
    >
      <button
        type="button"
        onClick={() => onJumpToTab('tuning')}
        className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 font-mono text-[11px] transition-colors ${
          matchedTone || activeTab === 'tuning'
            ? 'border-accent/70 bg-accent/15 text-text'
            : 'border-border bg-control/80 text-muted hover:border-accent hover:text-text'
        }`}
      >
        <SlidersHorizontal className="h-3 w-3 text-accent" aria-hidden="true" />
        <span>{matchedTone ? matchedTone.label : 'Custom Tone'}</span>
      </button>

      <button
        type="button"
        onClick={() => onJumpToTab('tuning')}
        className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-cyan/40 bg-cyan/10 px-2.5 font-mono text-[11px] tabular-nums text-cyan transition-colors hover:border-cyan"
      >
        <Disc3 className="h-3 w-3" aria-hidden="true" />
        <span>
          {Math.round(config.targetEnergy * 100)}% · {config.bpmRange.min}–{config.bpmRange.max} BPM
        </span>
      </button>

      <button
        type="button"
        onClick={() => onJumpToTab('tuning')}
        className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 font-mono text-[11px] transition-colors ${
          crossfadeSeconds > 0
            ? 'border-cyan/60 bg-cyan/15 text-cyan'
            : 'border-border bg-control/70 text-muted hover:border-muted hover:text-text'
        }`}
      >
        <AudioLines className="h-3 w-3" aria-hidden="true" />
        <span>Crossfade: {crossfadeSeconds > 0 ? `${crossfadeSeconds}s` : 'Off'}</span>
      </button>

      <button
        type="button"
        onClick={() => onJumpToTab('playlist')}
        className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 font-mono text-[11px] transition-colors ${
          savedCount > 0 || activeTab === 'playlist'
            ? 'border-cyan/60 bg-cyan/15 text-text'
            : 'border-border bg-control/70 text-muted hover:border-cyan hover:text-text'
        }`}
      >
        <Bookmark className="h-3 w-3 text-cyan" aria-hidden="true" />
        <span>Playlist ({savedCount})</span>
      </button>

      {onToggleRadioAutoplay ? (
        <button
          type="button"
          aria-pressed={radioAutoplay}
          onClick={onToggleRadioAutoplay}
          className={`inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 font-mono text-[11px] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
            radioAutoplay
              ? 'border-accent/70 bg-accent/15 text-accent shadow-[0_0_12px_rgba(255,107,26,0.18)]'
              : 'border-border bg-control/70 text-muted hover:border-muted hover:text-text'
          }`}
        >
          <Radio className="h-3 w-3" aria-hidden="true" />
          <span>Radio {radioAutoplay ? 'ON' : 'OFF'}</span>
        </button>
      ) : null}

      {sleepState && sleepState.mode !== 'off' ? (
        <button
          type="button"
          onClick={onCancelSleepTimer}
          title="Click to cancel sleep timer"
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border border-cyan bg-cyan/20 px-2.5 font-mono text-[11px] tabular-nums text-cyan shadow-[0_0_14px_rgba(77,201,230,0.22)] transition-all hover:bg-cyan/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan"
        >
          <Moon className="h-3 w-3" aria-hidden="true" />
          <span>
            Sleep:{' '}
            {sleepState.mode === 'countdown'
              ? formatSleepCountdown(sleepState.remainingSeconds)
              : 'End of track'}
          </span>
        </button>
      ) : null}

      {config.moodFilters.length > 0 ? (
        <div className="ml-auto hidden items-center gap-1.5 md:flex">
          {config.moodFilters.slice(0, 3).map((mood) => (
            <span
              key={mood}
              className="rounded-[2px] border border-border bg-control/80 px-2 py-0.5 font-mono text-[10px] text-muted"
            >
              {mood}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
