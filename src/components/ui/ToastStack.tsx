'use client';

import { X } from 'lucide-react';

export interface ToastNotification {
  id: string;
  message: string;
  tone?: 'cyan' | 'accent';
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastStackProps {
  toasts: ToastNotification[];
  onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Deck notifications"
      className="pointer-events-none fixed right-4 bottom-40 z-50 flex w-full max-w-xs flex-col gap-2 sm:right-6 sm:bottom-36"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="status"
          className={`pointer-events-auto flex items-center justify-between gap-2 rounded-[2px] border bg-deck/95 px-3 py-2 text-xs shadow-[0_12px_30px_rgba(0,0,0,0.65)] backdrop-blur ${
            toast.tone === 'accent' ? 'border-accent/70 text-text' : 'border-cyan/70 text-text'
          }`}
        >
          <span className="min-w-0 flex-1 font-mono text-[11px]">{toast.message}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            {toast.actionLabel && toast.onAction ? (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  onDismiss(toast.id);
                }}
                className="cursor-pointer rounded-[2px] border border-cyan/50 bg-cyan/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan hover:bg-cyan hover:text-canvas"
              >
                {toast.actionLabel}
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => onDismiss(toast.id)}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] text-muted hover:text-text"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
