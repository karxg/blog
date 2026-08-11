import { useEffect, useRef } from "react";
import type { QuestionInputProps } from "@/types/feedback";
import type { TextConfig } from "@shared/types";
import { Input, Textarea } from "@/components/ui/Input";

function ShortTextBase({ question, value, onChange, onSubmit, autoFocus, disabled }: QuestionInputProps<string>) {
  const config = question.config as unknown as TextConfig;
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  return (
    <Input
      ref={ref}
      value={value ?? ""}
      disabled={disabled}
      placeholder={config.placeholder ?? "Type your answer…"}
      maxLength={config.maxLength}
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

function LongTextBase({ question, value, onChange, autoFocus, disabled }: QuestionInputProps<string>) {
  const config = question.config as unknown as TextConfig;
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  return (
    <div>
      <Textarea
        ref={ref}
        value={value ?? ""}
        disabled={disabled}
        placeholder={config.placeholder ?? "Type your answer…"}
        maxLength={config.maxLength}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[160px] rounded-[var(--control-radius)] text-lg leading-relaxed"
      />
      <p className="mt-2 text-xs text-text-tertiary">Shift + Enter for a new line · Enter to continue</p>
    </div>
  );
}

export function ShortTextQuestion(props: QuestionInputProps<string>) {
  return <ShortTextBase {...props} />;
}

export function LongTextQuestion(props: QuestionInputProps<string>) {
  const { onSubmit } = props;
  return (
    <div
      onKeyDown={(e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          onSubmit();
        }
      }}
    >
      <LongTextBase {...props} />
    </div>
  );
}
