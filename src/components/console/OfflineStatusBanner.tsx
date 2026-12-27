'use client';

import { RefreshCw, WifiOff } from 'lucide-react';

interface OfflineStatusBannerProps {
  isOffline: boolean;
  onRetryConnection?: () => void;
}

export function OfflineStatusBanner({
  isOffline,
  onRetryConnection,
}: OfflineStatusBannerProps) {
  if (!isOffline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-accent/60 bg-accent/10 px-3.5 py-2 text-xs text-accent"
    >
      <div className="flex items-center gap-2">
        <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-mono text-[11px]">
          OFFLINE MODE — Network lost. Local crates and cached telemetry stay available until reconnected.
        </span>
      </div>
      {onRetryConnection ? (
        <button
          type="button"
          onClick={onRetryConnection}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1 rounded-[2px] border border-accent/60 bg-deck px-2.5 font-mono text-[10px] text-accent uppercase hover:bg-accent/15"
        >
          <RefreshCw className="h-3 w-3" aria-hidden="true" />
          Check
        </button>
      ) : null}
    </div>
  );
}
