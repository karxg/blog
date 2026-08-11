export function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="text-sm text-text-secondary">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight text-text-primary">{value}</p>
      {hint ? <p className="mt-1 text-xs text-text-tertiary">{hint}</p> : null}
    </div>
  );
}
