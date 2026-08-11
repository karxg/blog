import { useEffect, useRef } from "react";
import type { QuestionInputProps } from "@/types/feedback";
import type { DateConfig } from "@shared/types";
import { Input } from "@/components/ui/Input";

export function DateQuestion({ question, value, onChange, onSubmit, autoFocus, disabled }: QuestionInputProps<string>) {
  const config = question.config as unknown as DateConfig;
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  return (
    <Input
      ref={ref}
      type="date"
      min={config.minDate}
      max={config.maxDate}
      value={value ?? ""}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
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
