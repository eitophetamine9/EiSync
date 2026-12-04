interface KeycapProps {
  label: string;
  description?: string;
}

export function Keycap({ label, description }: KeycapProps) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      <kbd className="rounded-[2px] border border-border bg-control px-1.5 py-0.5 font-mono text-[11px] font-medium text-text">
        {label}
      </kbd>
      {description ? <span>{description}</span> : null}
    </span>
  );
}
