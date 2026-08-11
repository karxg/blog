import { useEffect, useRef } from "react";
import type { QuestionInputProps } from "@/types/feedback";
import type { NumberConfig } from "@shared/types";
import { Input } from "@/components/ui/Input";

export function NumberQuestion({ question, value, onChange, onSubmit, autoFocus, disabled }: QuestionInputProps<number>) {
  const config = question.config as unknown as NumberConfig;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  return (
    <Input
      ref={ref}
      type="number"
      inputMode="decimal"
      min={config.min}
      max={config.max}
      value={value ?? ""}
      disabled={disabled}
      placeholder={config.placeholder ?? "0"}
      onChange={(e) => onChange(e.target.value === "" ? (undefined as never) : Number(e.target.value))}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onSubmit();
        }
      }}
      className="h-14 rounded-[var(--control-radius)] text-lg"
    />
  );
}
