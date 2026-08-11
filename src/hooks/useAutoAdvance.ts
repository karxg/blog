import { useEffect, useRef, useState } from "react";
import { DURATION } from "@/lib/animations";

/**
 * Drives the "select → brief pause → advance" behavior for fast question
 * types (rating, yes/no, NPS, single-choice).
 *
 * Fix for the reported bug: selecting an option used to call onAdvance
 * immediately, so there was no way to change your mind before the app
 * jumped to the next question. Now every change to `value` (re)starts the
 * countdown from zero — picking a different option cancels the pending
 * advance and gives you the same window again. Returns `pending` so the UI
 * can show a subtle "tap another to change" affordance during the window.
 */
export function useAutoAdvance(
  value: unknown,
  onAdvance: () => void,
  opts: { enabled: boolean; delayMs?: number },
): { pending: boolean; cancel: () => void } {
  const [pending, setPending] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const onAdvanceRef = useRef(onAdvance);
  onAdvanceRef.current = onAdvance;

  const isEmpty = value === undefined || value === null || value === "";

  useEffect(() => {
    clearTimeout(timerRef.current);
    if (!opts.enabled || isEmpty) {
      setPending(false);
      return;
    }
    setPending(true);
    timerRef.current = setTimeout(() => {
      setPending(false);
      onAdvanceRef.current();
    }, opts.delayMs ?? DURATION.selectConfirm);
    return () => clearTimeout(timerRef.current);
    // Intentionally keyed on the value + enabled flag only — a new value (including
    // re-selecting after changing your mind) always restarts the window.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, opts.enabled, isEmpty]);

  function cancel() {
    clearTimeout(timerRef.current);
    setPending(false);
  }

  return { pending, cancel };
}
