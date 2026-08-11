import { useEffect } from "react";
import { cn } from "@/lib/utils";
import type { QuestionInputProps } from "@/types/feedback";
import type { NpsConfig } from "@shared/types";
import { PendingHint } from "../PendingHint";

export function NpsQuestion({ question, value, onChange, autoFocus, pending }: QuestionInputProps<number>) {
  const config = question.config as unknown as NpsConfig;
  const options = Array.from({ length: 11 }, (_, i) => i);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 0 && n <= 9 && e.key !== " ") {
        onChange(n);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onChange]);

  return (
    <div>
      <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={question.title}>
        {options.map((n) => {
          const selected = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected}
              autoFocus={autoFocus && n === 0}
              onClick={() => onChange(n)}
              className={cn(
                "flex h-11 min-w-[44px] items-center justify-center rounded-[var(--control-radius)] border text-sm font-medium",
                "transition-[transform,background-color,border-color] duration-fast active:scale-95",
                selected
                  ? cn("border-accent bg-accent text-accent-contrast scale-105", pending && "animate-[pulse_1.1s_ease-in-out_infinite]")
                  : "border-border-strong bg-surface text-text-primary hover:bg-surface-hover",
              )}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex justify-between text-sm text-text-tertiary">
        <span>{config.lowLabel ?? "Not likely"}</span>
        <span>{config.highLabel ?? "Extremely likely"}</span>
      </div>
      {pending ? <PendingHint /> : null}
    </div>
  );
}
