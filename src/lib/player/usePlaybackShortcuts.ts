'use client';

import { useEffect } from 'react';

export interface PlaybackShortcutHandlers {
  onTogglePlayPause: () => void;
  onNextTrack: () => void;
  onMoveSelectedDown: () => void;
  onMoveSelectedUp: () => void;
  onRerollQueue: () => void;
  onFocusCommandBar?: () => void;
  onToggleShortcuts?: () => void;
  onToggleSavePlaylist?: () => void;
  onToggleMute?: () => void;
  onUndoQueue?: () => void;
  onRemoveSelected?: () => void;
  onTogglePinSelected?: () => void;
  onCycleRepeat?: () => void;
  onDropCue?: () => void;
  onToggleZenMode?: () => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName;
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    tagName === 'SELECT' ||
    target.isContentEditable
  );
}

export function usePlaybackShortcuts(handlers: PlaybackShortcutHandlers): void {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isEditableElement(event.target)) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        handlers.onTogglePlayPause();
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'n') {
        event.preventDefault();
        handlers.onNextTrack();
      } else if (key === 'j') {
        event.preventDefault();
        handlers.onMoveSelectedDown();
      } else if (key === 'k') {
        event.preventDefault();
        handlers.onMoveSelectedUp();
      } else if (key === 'r') {
        event.preventDefault();
        handlers.onRerollQueue();
      } else if (key === 'p' && handlers.onToggleSavePlaylist) {
        event.preventDefault();
        handlers.onToggleSavePlaylist();
      } else if (key === 'm' && handlers.onToggleMute) {
        event.preventDefault();
        handlers.onToggleMute();
      } else if (key === 'u' && handlers.onUndoQueue) {
        event.preventDefault();
        handlers.onUndoQueue();
      } else if (key === 'x' && handlers.onRemoveSelected) {
        event.preventDefault();
        handlers.onRemoveSelected();
      } else if (key === 'f' && handlers.onTogglePinSelected) {
        event.preventDefault();
        handlers.onTogglePinSelected();
      } else if (key === 'l' && handlers.onCycleRepeat) {
        event.preventDefault();
        handlers.onCycleRepeat();
      } else if (key === 'c' && handlers.onDropCue) {
        event.preventDefault();
        handlers.onDropCue();
      } else if (key === 'z' && handlers.onToggleZenMode) {
        event.preventDefault();
        handlers.onToggleZenMode();
      } else if (event.key === '/' && handlers.onFocusCommandBar) {
        event.preventDefault();
        handlers.onFocusCommandBar();
      } else if (event.key === '?' && handlers.onToggleShortcuts) {
        event.preventDefault();
        handlers.onToggleShortcuts();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlers]);
}
