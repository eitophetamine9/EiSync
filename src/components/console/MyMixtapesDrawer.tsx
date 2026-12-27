'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Check, Copy, Disc3, ExternalLink, Trash2, X } from 'lucide-react';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface PublishedMixtapeItem {
  slug: string;
  title: string;
  url: string;
  trackCount: number;
  createdAt: string;
}

interface MyMixtapesDrawerProps {
  open: boolean;
  userEmail: string | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function MyMixtapesDrawer({
  open,
  userEmail,
  onClose,
  onNotify,
}: MyMixtapesDrawerProps) {
  const [mixtapes, setMixtapes] = useState<PublishedMixtapeItem[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusTrap(drawerRef, open, onClose);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const requestKey = open && userEmail ? userEmail : null;
  const loading = Boolean(requestKey) && loadedKey !== requestKey;

  useEffect(() => {
    if (!requestKey) {
      return;
    }
    let active = true;
    fetch('/api/mixtapes')
      .then((res) => (res.ok ? (res.json() as Promise<{ mixtapes?: PublishedMixtapeItem[] }>) : null))
      .then((data) => {
        if (active && Array.isArray(data?.mixtapes)) {
          setMixtapes(data.mixtapes);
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

  if (!open) {
    return null;
  }

  const handleCopy = (item: PublishedMixtapeItem) => {
    const fullUrl = `${window.location.origin}${item.url}`;
    void navigator.clipboard
      ?.writeText(fullUrl)
      .then(() => {
        if (copyTimerRef.current) {
          clearTimeout(copyTimerRef.current);
        }
        setCopiedSlug(item.slug);
        onNotify(`Copied link for "${item.title}"`);
        copyTimerRef.current = setTimeout(() => {
          setCopiedSlug(null);
          copyTimerRef.current = null;
        }, 1800);
      })
      .catch(() => undefined);
  };

  const handleDelete = async (slug: string, title: string) => {
    if (deletingSlug) {
      return;
    }
    setDeletingSlug(slug);
    try {
      const qs = new URLSearchParams({ slug });
      const res = await fetch(`/api/mixtapes?${qs.toString()}`, { method: 'DELETE' });
      if (res.ok) {
        setMixtapes((prev) => prev.filter((item) => item.slug !== slug));
        onNotify(`Deleted mixtape "${title}"`);
      } else {
        onNotify('Could not delete mixtape.');
      }
    } catch {
      onNotify('Network error while deleting mixtape.');
    } finally {
      setDeletingSlug(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-mixtapes-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex justify-end bg-canvas/75 backdrop-blur-sm"
    >
      <div
        ref={drawerRef}
        onClick={(event) => event.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col border-l border-border bg-deck shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Disc3 className="h-4 w-4 text-accent" aria-hidden="true" />
            <h2 id="my-mixtapes-title" className="text-sm font-semibold text-text">
              My Published Mixtapes
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close published mixtapes drawer"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-control text-muted hover:border-cyan hover:text-text"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {!userEmail ? (
            <p className="rounded-[2px] border border-dashed border-border p-4 text-xs text-muted">
              Sign in with Google or Email to manage and delete your published mixtapes.
            </p>
          ) : loading ? (
            <div className="space-y-2">
              <div className="h-16 animate-pulse rounded-[2px] border border-border bg-control/60" />
              <div className="h-16 animate-pulse rounded-[2px] border border-border bg-control/60" />
            </div>
          ) : mixtapes.length === 0 ? (
            <p className="rounded-[2px] border border-dashed border-border p-4 text-xs text-muted">
              No published mixtapes yet. Use &ldquo;Share Mixtape&rdquo; in the Playlist crate to publish a link.
            </p>
          ) : (
            <ul className="space-y-2">
              {mixtapes.map((item) => (
                <li
                  key={item.slug}
                  className="flex items-center justify-between gap-2 rounded-[2px] border border-border bg-control/70 px-3 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-text">{item.title}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-muted">
                      {item.trackCount} track{item.trackCount === 1 ? '' : 's'} ·{' '}
                      {new Date(item.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(item)}
                      aria-label={`Copy link for ${item.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted hover:border-cyan hover:text-cyan"
                    >
                      {copiedSlug === item.slug ? (
                        <Check className="h-3.5 w-3.5 text-cyan" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                    <Link
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${item.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[2px] border border-border bg-deck text-muted hover:border-cyan hover:text-cyan"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      disabled={deletingSlug === item.slug}
                      onClick={() => void handleDelete(item.slug, item.title)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-deck text-muted hover:border-danger hover:text-danger disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
