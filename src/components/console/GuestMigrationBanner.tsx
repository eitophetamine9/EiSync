'use client';

import { CloudUpload, X } from 'lucide-react';

interface GuestMigrationBannerProps {
  localCrateCount: number;
  localTrackCount: number;
  migrating: boolean;
  onMigrate: () => Promise<void>;
  onDismiss: () => void;
}

export function GuestMigrationBanner({
  localCrateCount,
  localTrackCount,
  migrating,
  onMigrate,
  onDismiss,
}: GuestMigrationBannerProps) {
  if (localTrackCount <= 0) {
    return null;
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-cyan/50 bg-cyan/10 px-3.5 py-2 text-xs text-text"
    >
      <div className="flex items-center gap-2">
        <CloudUpload className="h-4 w-4 shrink-0 text-cyan" aria-hidden="true" />
        <span>
          Found <strong className="font-mono text-cyan">{localTrackCount}</strong> local guest track
          {localTrackCount === 1 ? '' : 's'} across{' '}
          <strong className="font-mono text-cyan">{localCrateCount}</strong> crate
          {localCrateCount === 1 ? '' : 's'}. Sync them to your cloud account?
        </span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void onMigrate()}
          disabled={migrating}
          className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-[2px] bg-cyan px-3 py-1 font-mono text-[11px] font-semibold text-canvas transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {migrating ? 'Syncing...' : 'Sync to Account'}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss local crate sync banner"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck/70 text-muted hover:text-text"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
