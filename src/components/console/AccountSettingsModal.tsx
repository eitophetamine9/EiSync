'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, ShieldCheck, Trash2, UserCheck, X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { authClient } from '@/lib/auth/client';

interface AccountSummaryResponse {
  user: {
    id: string;
    email: string;
    name: string;
  };
  providers: string[];
  summary: {
    savedTracks: number;
    crates: number;
    historyEntries: number;
    cuePoints: number;
    vibePresets: number;
    mixtapes: number;
  };
}

interface AccountSettingsModalProps {
  open: boolean;
  userEmail: string | null;
  spotifyReady: boolean;
  onClose: () => void;
  onClearHistory: () => Promise<void>;
  onDisconnectSpotify: () => Promise<void>;
  onNotify: (message: string) => void;
}

export function AccountSettingsModal({
  open,
  userEmail,
  spotifyReady,
  onClose,
  onClearHistory,
  onDisconnectSpotify,
  onNotify,
}: AccountSettingsModalProps) {
  const [data, setData] = useState<AccountSummaryResponse | null>(null);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [clearingHistory, setClearingHistory] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useFocusTrap(dialogRef, open && Boolean(userEmail), onClose);

  const requestKey = open && userEmail ? userEmail : null;
  const loading = Boolean(requestKey) && loadedKey !== requestKey;

  useEffect(() => {
    if (!requestKey) {
      return;
    }
    let active = true;
    fetch('/api/account')
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as AccountSummaryResponse;
      })
      .then((payload) => {
        if (active) {
          setData(payload);
          setErrorMessage(null);
        }
      })
      .catch(() => {
        if (active) {
          setErrorMessage('Could not load account summary.');
        }
      })
      .finally(() => {
        if (active) {
          setLoadedKey(requestKey);
        }
      });

    return () => {
      active = false;
    };
  }, [requestKey]);

  if (!open || !userEmail) {
    return null;
  }

  const handleExport = () => {
    const anchor = document.createElement('a');
    anchor.href = '/api/account/export';
    anchor.download = `eisync-account-export-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    onNotify('Downloading full EiSync account JSON export.');
  };

  const handleClearHistory = async () => {
    setClearingHistory(true);
    try {
      await onClearHistory();
      setData((prev) =>
        prev
          ? {
              ...prev,
              summary: { ...prev.summary, historyEntries: 0 },
            }
          : prev,
      );
      onNotify('Cleared cloud listening history.');
    } finally {
      setClearingHistory(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmEmail.trim().toLowerCase() !== userEmail.trim().toLowerCase() || deleting) {
      return;
    }
    setDeleting(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmEmail: confirmEmail.trim() }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setErrorMessage(body?.error ?? 'Account deletion failed.');
        return;
      }
      await authClient.signOut().catch(() => undefined);
      window.location.replace(window.location.origin);
    } catch {
      setErrorMessage('Network error while deleting account.');
    } finally {
      setDeleting(false);
    }
  };

  const providers = data?.providers ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-settings-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/80 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        onClick={(event) => event.stopPropagation()}
        className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-[2px] border border-border bg-deck shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-cyan" aria-hidden="true" />
            <h2 id="account-settings-title" className="text-sm font-semibold text-text">
              Account &amp; Data Privacy Hub
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account settings"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-muted hover:border-cyan hover:text-text"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          <div className="rounded-[2px] border border-border bg-control/70 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] tracking-wider text-muted uppercase">SIGNED IN AS</p>
                <p className="mt-0.5 font-mono text-xs text-text">{userEmail}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-[2px] border border-cyan/40 bg-cyan/10 px-2 py-0.5 font-mono text-[10px] text-cyan uppercase">
                <UserCheck className="h-3 w-3" aria-hidden="true" />
                Verified Session
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {providers.length > 0 ? (
                providers.map((provider) => (
                  <span
                    key={provider}
                    className="rounded-[2px] border border-border bg-deck px-2 py-0.5 font-mono text-[10px] text-text uppercase"
                  >
                    {provider}
                  </span>
                ))
              ) : (
                <span className="font-mono text-[10px] text-muted">
                  {loading ? 'Loading providers...' : 'Email & Password'}
                </span>
              )}
              {spotifyReady ? (
                <button
                  type="button"
                  onClick={() => void onDisconnectSpotify()}
                  className="cursor-pointer rounded-[2px] border border-spotify/50 bg-spotify/10 px-2 py-0.5 font-mono text-[10px] text-spotify hover:border-danger hover:text-danger"
                >
                  SPOTIFY CONNECTED · DISCONNECT
                </button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Crates', value: data?.summary.crates ?? 0 },
              { label: 'Saved Tracks', value: data?.summary.savedTracks ?? 0 },
              { label: 'History', value: data?.summary.historyEntries ?? 0 },
              { label: 'Cue Points', value: data?.summary.cuePoints ?? 0 },
              { label: 'Vibe Presets', value: data?.summary.vibePresets ?? 0 },
              { label: 'Mixtapes', value: data?.summary.mixtapes ?? 0 },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-[2px] border border-border bg-control/50 px-3 py-2"
              >
                <p className="font-mono text-[10px] text-muted uppercase">{item.label}</p>
                <p className="mt-1 font-mono text-base font-semibold text-text">
                  {loading ? '—' : item.value}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-cyan/60 bg-cyan/10 px-3 py-1.5 font-mono text-[11px] text-cyan transition-colors hover:bg-cyan/20"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export All Data (JSON)
            </button>
            <button
              type="button"
              onClick={() => void handleClearHistory()}
              disabled={clearingHistory}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-control px-3 py-1.5 font-mono text-[11px] text-text transition-colors hover:border-accent disabled:opacity-50"
            >
              Clear Listening History
            </button>
          </div>

          <div className="rounded-[2px] border border-danger/40 bg-danger/5 p-3">
            <p className="font-mono text-[11px] font-semibold text-danger uppercase">
              Danger Zone — Delete Account
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Permanently deletes your EiSync account, encrypted OAuth tokens, saved crates, cues,
              presets, signals, and listening history. Type <span className="font-mono text-text">{userEmail}</span> below to confirm.
            </p>
            <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                value={confirmEmail}
                onChange={(event) => setConfirmEmail(event.target.value)}
                placeholder={userEmail}
                aria-label="Confirm email to delete account"
                className="min-h-9 flex-1 rounded-[2px] border border-border bg-canvas px-2.5 font-mono text-xs text-text focus:border-danger focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleDeleteAccount()}
                disabled={
                  deleting ||
                  confirmEmail.trim().toLowerCase() !== userEmail.trim().toLowerCase()
                }
                className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-danger bg-danger px-3 py-1.5 font-mono text-[11px] font-semibold text-canvas transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {deleting ? 'Deleting...' : 'Delete Account'}
              </button>
            </div>
          </div>

          {errorMessage ? (
            <p role="alert" className="font-mono text-[11px] text-danger">
              {errorMessage}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
