import { cn } from "@/lib/utils";
import type { QuestionInputProps } from "@/types/feedback";
import { PendingHint } from "../PendingHint";

export function YesNoQuestion({ value, onChange, autoFocus, pending }: QuestionInputProps<"yes" | "no">) {
  return (
    <div>
      <div className="flex gap-3 sm:gap-4" role="radiogroup" aria-label="Yes or no">
        {(["yes", "no"] as const).map((v) => {
          const selected = value === v;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={selected}
              autoFocus={autoFocus && v === "yes"}
              onClick={() => onChange(v)}
              className={cn(
                "flex-1 min-h-[68px] rounded-[var(--control-radius)] border text-lg font-medium capitalize",
                "transition-[transform,background-color,border-color] duration-fast active:scale-[0.97]",
                selected
                  ? cn("border-accent bg-accent text-accent-contrast", pending && "animate-[pulse_1.1s_ease-in-out_infinite]")
                  : "border-border-strong bg-surface text-text-primary hover:bg-surface-hover",
              )}
            >
              {v}
            </button>
          );
        })}
      </div>
      {pending ? <PendingHint /> : null}
    </div>
  );
}
