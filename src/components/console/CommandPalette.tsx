'use client';

import { useEffect, useRef, useState } from 'react';
import { Command, Search, X } from 'lucide-react';
import { rankFuzzyItems } from '@/lib/fuzzyMatch';

export interface CommandPaletteAction {
  id: string;
  group: 'Action' | 'Tone' | 'Playlist' | 'Track';
  label: string;
  hint?: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  actions: CommandPaletteAction[];
  onClose: () => void;
}

export function CommandPalette({ open, actions, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const filtered = rankFuzzyItems(
    actions,
    query,
    (item) => `${item.group} ${item.label} ${item.hint ?? ''}`,
    14,
  );
  const safeActiveIndex = filtered.length === 0 ? 0 : Math.min(activeIndex, filtered.length - 1);

  useEffect(() => {
    if (!open) {
      return;
    }
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    inputRef.current?.focus();
    return () => {
      previousFocusRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (filtered.length > 0 ? (prev + 1) % filtered.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0,
        );
      } else if (event.key === 'Enter' && filtered[safeActiveIndex]) {
        event.preventDefault();
        filtered[safeActiveIndex]!.run();
        setQuery('');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filtered, onClose, open, safeActiveIndex]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio Command Palette"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-canvas/80 px-4 pt-16 backdrop-blur-sm sm:pt-24"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-[4px] border border-cyan/50 bg-deck shadow-[0_24px_60px_rgba(0,0,0,0.85)]"
      >
        <div className="flex items-center gap-2 border-b border-border bg-control/80 px-3 py-2.5">
          <Search className="h-4 w-4 text-cyan" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to track, playlist, DJ tone, or deck action..."
            className="min-w-0 flex-1 bg-transparent font-mono text-xs text-text placeholder:text-muted focus:outline-none"
          />
          <button
            type="button"
            aria-label="Close command palette"
            onClick={onClose}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] text-muted hover:text-text"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <ul
          data-lenis-prevent
          className="console-scroll max-h-80 divide-y divide-border/70 overflow-y-auto"
        >
          {filtered.length === 0 ? (
            <li className="px-4 py-6 text-center font-mono text-xs text-muted">
              No matching commands or tracks.
            </li>
          ) : (
            filtered.map((item, idx) => {
              const highlighted = idx === safeActiveIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.run();
                      setQuery('');
                      onClose();
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                      highlighted ? 'bg-cyan/15 text-text' : 'text-muted hover:bg-control/60'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="shrink-0 rounded-[2px] border border-border bg-control px-1.5 py-0.5 font-mono text-[9px] text-cyan uppercase">
                        {item.group}
                      </span>
                      <span className="truncate text-xs font-medium text-text">{item.label}</span>
                    </div>
                    {item.hint ? (
                      <span className="shrink-0 font-mono text-[10px] text-muted">{item.hint}</span>
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-border bg-control/60 px-3 py-1.5 font-mono text-[10px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Command className="h-3 w-3 text-accent" aria-hidden="true" />
            ↑↓ navigate · Enter run · Esc close
          </span>
          <span>{filtered.length} shown</span>
        </div>
      </div>
    </div>
  );
}
