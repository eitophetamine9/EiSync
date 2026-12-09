'use client';

import { useEffect, useRef } from 'react';
import { Keyboard, X } from 'lucide-react';

interface ShortcutOverlayProps {
  open: boolean;
  onClose: () => void;
}

const DECK_SHORTCUTS = [
  { key: 'Ctrl+K', label: 'Open fuzzy Command Palette for tracks, tones & actions' },
  { key: 'Space', label: 'Toggle Play / Pause across active deck' },
  { key: 'N', label: 'Skip to next track (under 20s logs early skip)' },
  { key: 'M', label: 'Mute or unmute master deck volume immediately' },
  { key: 'L', label: 'Cycle Repeat mode (Off → Queue → Track)' },
  { key: 'C', label: 'Drop a DJ Hot Cue at the current playback timestamp' },
  { key: 'Z', label: 'Toggle distraction-free Zen Theater Mode' },
  { key: 'F / X / U', label: 'Pin selected slot / Remove row / Undo last queue change' },
  { key: 'J / K', label: 'Move selected queue track lower or higher' },
  { key: 'R', label: 'Shuffle and re-roll the unplayed queue' },
  { key: 'P', label: 'Keep or remove current track in your active Playlist' },
  { key: '/', label: 'Jump straight to AI Vibe Command Bar' },
  { key: '?', label: 'Open or close this keyboard cheat sheet' },
] as const;

export function ShortcutOverlay({ open, onClose }: ShortcutOverlayProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Deck keyboard shortcuts"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-[4px] border border-border bg-deck p-5 shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 className="font-mono text-xs font-semibold tracking-wider text-text uppercase">
              Deck Keyboard Shortcuts
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close keyboard shortcuts"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-muted hover:text-text"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul className="mt-3 flex flex-col divide-y divide-border">
          {DECK_SHORTCUTS.map((item) => (
            <li key={item.key} className="flex items-center gap-3 py-2.5">
              <kbd className="min-w-14 shrink-0 rounded-[2px] border border-border bg-control px-2 py-0.5 text-center font-mono text-[11px] font-semibold text-cyan">
                {item.key}
              </kbd>
              <span className="text-xs text-muted">{item.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
