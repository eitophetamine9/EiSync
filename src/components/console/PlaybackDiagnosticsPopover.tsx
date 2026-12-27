'use client';

import { useState } from 'react';
import { Activity, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import type { PlaybackDiagnosticsSnapshot, ProviderConnectionStatus } from '@/types/player';
import type { TrackSource } from '@/types/track';

interface PlaybackDiagnosticsPopoverProps {
  diagnostics: PlaybackDiagnosticsSnapshot;
  providerStatus: Record<TrackSource, ProviderConnectionStatus>;
  crossfadeSeconds: number;
  isOffline?: boolean;
}

export function PlaybackDiagnosticsPopover({
  diagnostics,
  providerStatus,
  crossfadeSeconds,
  isOffline = false,
}: PlaybackDiagnosticsPopoverProps) {
  const [open, setOpen] = useState(false);
  const hasIssue = isOffline || Boolean(diagnostics.lastError);

  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label="Audio engine diagnostics"
        title="Playback Diagnostics"
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex h-11 cursor-pointer items-center gap-1 rounded-[6px] border bg-control/90 px-2.5 font-mono text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan ${
          hasIssue
            ? 'border-accent text-accent'
            : 'border-border/80 text-muted hover:border-cyan hover:text-text'
        }`}
      >
        <Activity className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Diag</span>
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Playback Engine Diagnostics"
          className="absolute right-0 bottom-13 z-40 w-72 rounded-[2px] border border-border bg-deck p-3 shadow-[0_16px_40px_rgba(0,0,0,0.75)]"
        >
          <div className="mb-2 flex items-center justify-between border-b border-border pb-1.5">
            <span className="font-mono text-[10px] font-semibold tracking-wider text-cyan uppercase">
              Playback Diagnostics
            </span>
            <button
              type="button"
              aria-label="Close diagnostics"
              onClick={() => setOpen(false)}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] text-muted hover:text-text"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-2 text-[11px]">
            <div className="grid grid-cols-2 gap-1.5 font-mono">
              <div className="rounded-[2px] border border-border bg-control/70 px-2 py-1.5">
                <p className="text-[9px] text-muted uppercase">Active Adapter</p>
                <p className="mt-0.5 text-text uppercase">{diagnostics.activeSource ?? 'idle'}</p>
              </div>
              <div className="rounded-[2px] border border-border bg-control/70 px-2 py-1.5">
                <p className="text-[9px] text-muted uppercase">Crossfade</p>
                <p className="mt-0.5 text-cyan">
                  {crossfadeSeconds > 0 ? `${crossfadeSeconds}s` : 'Off'}
                </p>
              </div>
              <div className="rounded-[2px] border border-border bg-control/70 px-2 py-1.5">
                <p className="text-[9px] text-muted uppercase">Auto-Recovered</p>
                <p className="mt-0.5 text-cyan">{diagnostics.fallbackRecoveries}</p>
              </div>
              <div className="rounded-[2px] border border-border bg-control/70 px-2 py-1.5">
                <p className="text-[9px] text-muted uppercase">Blocked Embeds</p>
                <p className="mt-0.5 text-accent">{diagnostics.unembeddableCount}</p>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-[2px] border border-border bg-control/50 px-2.5 py-1.5 font-mono text-[10px]">
              <span className="text-muted">YouTube / Spotify</span>
              <span className="text-text uppercase">
                {providerStatus.youtube} / {providerStatus.spotify}
              </span>
            </div>

            <div className="flex items-center justify-between rounded-[2px] border border-border bg-control/50 px-2.5 py-1.5 font-mono text-[10px]">
              <span className="text-muted">Resolved Cache</span>
              <span className="text-cyan">{diagnostics.resolvedMatchesCount} match(es)</span>
            </div>

            {isOffline ? (
              <div className="flex items-center gap-1.5 rounded-[2px] border border-accent/50 bg-accent/10 px-2.5 py-1.5 font-mono text-[10px] text-accent">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Browser offline — streaming paused until reconnected</span>
              </div>
            ) : diagnostics.lastError ? (
              <div className="flex items-start gap-1.5 rounded-[2px] border border-accent/50 bg-accent/10 px-2.5 py-1.5 font-mono text-[10px] text-accent">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="break-words">{diagnostics.lastError}</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 rounded-[2px] border border-cyan/35 bg-cyan/10 px-2.5 py-1.5 font-mono text-[10px] text-cyan">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>All audio adapters healthy</span>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
