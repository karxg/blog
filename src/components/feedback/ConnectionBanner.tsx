/** Human, reassuring copy for connection problems (PRD section 50/74) — never "Error 500". */
export function ConnectionBanner({ kind }: { kind: "offline" | "save-error" }) {
  const message =
    kind === "offline"
      ? "You're offline. Your answer is safe on this device — we'll save it once you're back."
      : "Your answer hasn't been lost. We'll keep trying to save it.";

  return (
    <div
      role="status"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-4 animate-fade-in"
    >
      <div className="rounded-full border border-border-strong bg-surface px-4 py-2 text-sm text-text-secondary shadow-lg">
        {message}
      </div>
    </div>
  );
}
