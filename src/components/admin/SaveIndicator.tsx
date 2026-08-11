export type SaveState = "idle" | "saving" | "saved" | "error";

export function SaveIndicator({ state, onRetry }: { state: SaveState; onRetry?: () => void }) {
  if (state === "idle") return null;
  return (
    <span className="flex items-center gap-1.5 text-xs text-text-tertiary">
      {state === "saving" && "Saving…"}
      {state === "saved" && "Saved"}
      {state === "error" && (
        <>
          <span className="text-danger">Couldn't save changes.</span>
          {onRetry ? (
            <button onClick={onRetry} className="font-medium text-accent underline underline-offset-2">
              Retry
            </button>
          ) : null}
        </>
      )}
    </span>
  );
}
