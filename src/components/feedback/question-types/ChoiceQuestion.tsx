import { cn } from "@/lib/utils";
import type { QuestionInputProps } from "@/types/feedback";
import type { MultipleChoiceConfig } from "@shared/types";
import { PendingHint } from "../PendingHint";

export function ChoiceQuestion({ question, value, onChange, disabled, pending }: QuestionInputProps<string | string[]>) {
  const config = question.config as unknown as MultipleChoiceConfig;
  const options = config.options ?? [];
  const allowMultiple = Boolean(config.allowMultiple);
  const selectedIds = allowMultiple ? ((value as string[]) ?? []) : value ? [value as string] : [];

  function toggle(optionId: string) {
    if (disabled) return;
    if (allowMultiple) {
      const next = selectedIds.includes(optionId)
        ? selectedIds.filter((id) => id !== optionId)
        : [...selectedIds, optionId];
      onChange(next);
    } else {
      onChange(optionId);
    }
  }

  return (
    <div>
      <div className="space-y-2.5" role={allowMultiple ? "group" : "radiogroup"} aria-label={question.title}>
        {options.map((opt, i) => {
          const selected = selectedIds.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              role={allowMultiple ? "checkbox" : "radio"}
              aria-checked={selected}
              onClick={() => toggle(opt.id)}
              disabled={disabled}
              className={cn(
                "flex w-full min-h-[52px] items-center gap-3 rounded-[var(--control-radius)] border px-4 py-3 text-left text-base",
                "transition-[transform,background-color,border-color] duration-fast active:scale-[0.99]",
                selected
                  ? cn(
                      "border-accent bg-accent/[0.06] text-text-primary",
                      pending && !allowMultiple && "animate-[pulse_1.1s_ease-in-out_infinite]",
                    )
                  : "border-border-strong bg-surface text-text-primary hover:bg-surface-hover",
              )}
            >
              <span
                className={cn(
                  "flex h-5 w-5 shrink-0 items-center justify-center border text-[11px] font-bold",
                  allowMultiple ? "rounded-[5px]" : "rounded-full",
                  selected ? "border-accent bg-accent text-accent-contrast" : "border-border-strong text-transparent",
                )}
                aria-hidden
              >
                ✓
              </span>
              <span className="flex-1">{opt.label}</span>
              <kbd className="hidden shrink-0 text-xs text-text-tertiary sm:inline">{i < 9 ? i + 1 : ""}</kbd>
            </button>
          );
        })}
      </div>
      {pending && !allowMultiple ? <PendingHint /> : null}
    </div>
  );
}
