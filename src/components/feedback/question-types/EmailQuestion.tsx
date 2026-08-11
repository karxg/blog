import { useEffect, useRef } from "react";
import type { QuestionInputProps } from "@/types/feedback";
import { Input } from "@/components/ui/Input";

export function EmailQuestion({ value, onChange, onSubmit, autoFocus, disabled }: QuestionInputProps<string>) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  return (
    <Input
      ref={ref}
      type="email"
      inputMode="email"
      autoComplete="email"
      value={value ?? ""}
      disabled={disabled}
      placeholder="you@example.com"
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
