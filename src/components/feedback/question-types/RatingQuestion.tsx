import { useEffect } from "react";
import { cn } from "@/lib/utils";
import type { QuestionInputProps } from "@/types/feedback";
import type { RatingConfig } from "@shared/types";
import { PendingHint } from "../PendingHint";

const EMOJI_SCALE = ["😞", "🙁", "😐", "🙂", "😄"];

export function RatingQuestion({ question, value, onChange, autoFocus, pending }: QuestionInputProps<number>) {
  const config = question.config as unknown as RatingConfig;
  const scale = config.scale ?? 5;
  const style = config.style ?? "numbers";
  const options = Array.from({ length: scale }, (_, i) => i + 1);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        onChange(Math.min(scale, (value ?? 0) + 1));
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        onChange(Math.max(1, (value ?? scale + 1) - 1));
      } else {
        const n = Number(e.key);
        if (Number.isInteger(n) && n >= 1 && n <= Math.min(scale, 9)) {
          onChange(n);
        } else if (e.key === "0" && scale === 10) {
          onChange(10);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [value, scale, onChange]);

  return (
    <div>
      <div
        className="flex flex-wrap justify-center gap-2 sm:gap-3"
        role="radiogroup"
        aria-label={question.title}
      >
        {options.map((n, i) => {
          const selected = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected}
              autoFocus={autoFocus && n === 1}
              onClick={() => onChange(n)}
              className={cn(
                "flex min-h-[52px] min-w-[52px] items-center justify-center rounded-[var(--control-radius)] border text-lg font-medium",
                "transition-[transform,background-color,border-color] duration-fast active:scale-95",
                style === "emoji" ? "text-2xl" : "",
                selected
                  ? cn("border-accent bg-accent text-accent-contrast scale-105", pending && "animate-[pulse_1.1s_ease-in-out_infinite]")
                  : "border-border-strong bg-surface text-text-primary hover:bg-surface-hover",
              )}
            >
              {style === "emoji" ? EMOJI_SCALE[Math.min(4, Math.floor((i / scale) * 5))] : style === "stars" ? "★" : n}
            </button>
          );
        })}
      </div>
      {(config.lowLabel || config.highLabel) && (
        <div className="mt-3 flex justify-between text-sm text-text-tertiary">
          <span>{config.lowLabel}</span>
          <span>{config.highLabel}</span>
        </div>
      )}
      {pending ? <PendingHint /> : null}
    </div>
  );
}
