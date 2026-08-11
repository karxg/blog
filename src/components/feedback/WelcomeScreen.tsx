import { useEffect } from "react";
import { cn } from "@/lib/utils";
import type { ButtonStyle } from "@shared/types";

interface WelcomeScreenProps {
  title: string;
  description: string | null;
  questionCount: number;
  estimatedMinutes: number | null;
  onStart: () => void;
  loading?: boolean;
  buttonStyle: ButtonStyle;
}

const BUTTON_STYLE_CLASSES: Record<ButtonStyle, string> = {
  solid: "bg-accent text-accent-contrast hover:opacity-90",
  outline: "border-2 border-accent text-accent bg-transparent hover:bg-accent/[0.06]",
  soft: "bg-accent/[0.12] text-accent hover:bg-accent/[0.18]",
};

export function WelcomeScreen({ title, description, questionCount, estimatedMinutes, onStart, loading, buttonStyle }: WelcomeScreenProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Enter") onStart();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStart]);

  const meta = [
    questionCount > 0 ? `${questionCount} quick question${questionCount === 1 ? "" : "s"}` : null,
    estimatedMinutes ? `about ${estimatedMinutes} minute${estimatedMinutes === 1 ? "" : "s"}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center px-6 text-center">
      <div className="max-w-xl animate-rise-in">
        <h1
          className="text-balance text-3xl font-semibold leading-tight tracking-tight text-text-primary sm:text-4xl"
          style={{ fontFamily: "var(--font-heading)" }}
        >
          {title}
        </h1>
        {description ? <p className="mt-4 text-lg text-text-secondary">{description}</p> : null}
        {meta ? <p className="mt-3 text-sm text-text-tertiary">{meta}</p> : null}

        <div className="mt-10 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onStart}
            disabled={loading}
            className={cn(
              "inline-flex min-h-[56px] items-center justify-center rounded-[var(--control-radius)] px-8 text-base font-medium",
              "transition-[transform,background-color,opacity] duration-fast active:scale-[0.97] disabled:opacity-60",
              BUTTON_STYLE_CLASSES[buttonStyle],
            )}
          >
            {loading ? "Starting…" : "Start"}
          </button>
          <span className="text-sm text-text-tertiary">
            or press <kbd className="rounded border border-border-strong px-1.5 py-0.5 text-xs">Enter ↵</kbd>
          </span>
        </div>
      </div>
    </div>
  );
}
