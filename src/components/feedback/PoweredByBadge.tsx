/** Small persistent corner badge — hidden entirely when the project owner turns branding off. */
export function PoweredByBadge() {
  return (
    <div className="pointer-events-none fixed bottom-3 right-3 z-10">
      <span className="pointer-events-auto rounded-full border border-border bg-surface/90 px-2.5 py-1 text-[11px] font-medium text-text-tertiary shadow-sm backdrop-blur">
        Powered by Feedback
      </span>
    </div>
  );
}
