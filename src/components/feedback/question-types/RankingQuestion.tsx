import { cn } from "@/lib/utils";
import type { QuestionInputProps } from "@/types/feedback";
import type { RankingConfig } from "@shared/types";

/**
 * Up/down move buttons rather than drag-and-drop — dragging a ranked list on
 * a touch screen is notoriously finicky, and this keeps the control fully
 * keyboard/screen-reader operable too (PRD section 9/49: touch-first, no
 * hover-dependent interaction, accessible).
 */
export function RankingQuestion({ question, value, onChange, disabled }: QuestionInputProps<string[]>) {
  const config = question.config as unknown as RankingConfig;
  const options = config.options ?? [];
  const order = value && value.length === options.length ? value : options.map((o) => o.id);
  const labelFor = (id: string) => options.find((o) => o.id === id)?.label ?? id;

  function move(index: number, direction: -1 | 1) {
    if (disabled) return;
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target] as string, next[index] as string];
    onChange(next);
  }

  return (
    <ul className="space-y-2" aria-label={question.title}>
      {order.map((id, i) => (
        <li
          key={id}
          className="flex min-h-[52px] items-center gap-3 rounded-[var(--control-radius)] border border-border-strong bg-surface px-4 py-3"
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/[0.1] text-xs font-semibold text-accent">
            {i + 1}
          </span>
          <span className="flex-1 text-base text-text-primary">{labelFor(id)}</span>
          <div className="flex shrink-0 gap-1">
            <button
              type="button"
              disabled={disabled || i === 0}
              onClick={() => move(i, -1)}
              aria-label={`Move ${labelFor(id)} up`}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-md text-text-secondary transition-colors",
                "hover:bg-surface-hover disabled:opacity-30 disabled:pointer-events-none",
              )}
            >
              ↑
            </button>
            <button
              type="button"
              disabled={disabled || i === order.length - 1}
              onClick={() => move(i, 1)}
              aria-label={`Move ${labelFor(id)} down`}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-md text-text-secondary transition-colors",
                "hover:bg-surface-hover disabled:opacity-30 disabled:pointer-events-none",
              )}
            >
              ↓
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
