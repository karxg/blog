import { cn } from "@/lib/utils";
import type { ButtonStyle } from "@shared/types";

interface QuestionNavigationProps {
  onBack?: () => void;
  onContinue: () => void;
  canGoBack: boolean;
  isLast: boolean;
  showEnterHint?: boolean;
  disabled?: boolean;
  buttonStyle: ButtonStyle;
}

const BUTTON_STYLE_CLASSES: Record<ButtonStyle, string> = {
  solid: "bg-accent text-accent-contrast hover:opacity-90",
  outline: "border-2 border-accent text-accent bg-transparent hover:bg-accent/[0.06]",
  soft: "bg-accent/[0.12] text-accent hover:bg-accent/[0.18]",
};

export function QuestionNavigation({
  onBack,
  onContinue,
  canGoBack,
  isLast,
  showEnterHint,
  disabled,
  buttonStyle,
}: QuestionNavigationProps) {
  return (
    <div className="mt-8 flex items-center gap-4">
      {canGoBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="Go back"
          className="flex min-h-[44px] items-center px-2 text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
        >
          ← Back
        </button>
      ) : null}
      <button
        type="button"
        onClick={onContinue}
        disabled={disabled}
        className={cn(
          "inline-flex min-h-[44px] items-center justify-center rounded-[var(--control-radius)] px-6 text-[15px] font-medium",
          "transition-[transform,background-color,opacity] duration-fast active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none",
          BUTTON_STYLE_CLASSES[buttonStyle],
        )}
      >
        {isLast ? "Submit" : "OK"}
      </button>
      {showEnterHint ? (
        <span className="hidden text-sm text-text-tertiary sm:inline">
          press <kbd className="rounded border border-border-strong px-1.5 py-0.5 text-xs">Enter ↵</kbd>
        </span>
      ) : null}
    </div>
  );
}
