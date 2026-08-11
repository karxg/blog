import type { QuestionInputProps } from "@/types/feedback";
import type { SliderConfig } from "@shared/types";

export function SliderQuestion({ question, value, onChange, disabled }: QuestionInputProps<number>) {
  const config = question.config as unknown as SliderConfig;
  const min = config.min ?? 0;
  const max = config.max ?? 10;
  const step = config.step ?? 1;
  const current = value ?? Math.round((min + max) / 2);

  return (
    <div>
      <div className="mb-4 text-center text-4xl font-semibold tabular-nums text-text-primary">{current}</div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={current}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={question.title}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-border-strong accent-[var(--accent)]"
      />
      <div className="mt-3 flex justify-between text-sm text-text-tertiary">
        <span>{config.lowLabel ?? min}</span>
        <span>{config.highLabel ?? max}</span>
      </div>
    </div>
  );
}
