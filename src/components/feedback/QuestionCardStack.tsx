import type { ReactNode } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { CardStyle } from "@shared/types";

const CARD_STYLE_CLASSES: Record<CardStyle, string> = {
  elevated: "shadow-[0_30px_80px_-24px_rgba(0,0,0,0.35)] border border-border/60",
  flat: "border border-transparent",
  outlined: "border-2 border-border-strong shadow-none",
};

interface QuestionCardStackProps {
  children: ReactNode;
  cardStyle: CardStyle;
}

/**
 * Renders the active question as the top card of a stack, with two
 * decorative cards peeking out behind it — evokes a physical deck without
 * spoiling what the next question actually is. The caller re-keys this
 * component per question id so the entrance animation replays on advance.
 */
export function QuestionCardStack({ children, cardStyle }: QuestionCardStackProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div className="relative">
      <div
        aria-hidden
        className="absolute inset-x-4 top-3 h-full rounded-[var(--card-radius)] border border-border bg-surface/60"
        style={{ transform: "scale(0.96)", zIndex: 0 }}
      />
      <div
        aria-hidden
        className="absolute inset-x-8 top-6 h-full rounded-[var(--card-radius)] border border-border bg-surface/30"
        style={{ transform: "scale(0.92)", zIndex: -1 }}
      />
      <div
        className={cn(
          "relative z-10 rounded-[var(--card-radius)] bg-[var(--card-color)] px-6 py-10 sm:px-12 sm:py-14",
          CARD_STYLE_CLASSES[cardStyle],
          reducedMotion ? "animate-fade-in" : "animate-card-in",
        )}
      >
        {children}
      </div>
    </div>
  );
}
