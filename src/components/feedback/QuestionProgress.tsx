import type { ProgressStyle } from "@shared/types";

interface QuestionProgressProps {
  style: ProgressStyle;
  current: number; // 1-based
  total: number;
}

export function QuestionProgress({ style, current, total }: QuestionProgressProps) {
  if (style === "none" || total <= 1) return null;
  const percent = Math.round((current / total) * 100);

  if (style === "count") {
    return (
      <div className="fixed left-0 right-0 top-0 z-10 flex justify-center pt-4 text-xs font-medium tabular-nums text-text-tertiary">
        {String(current).padStart(2, "0")} / {String(total).padStart(2, "0")}
      </div>
    );
  }

  // "bar" and "line" both render a thin top bar; "line" is just a lighter-weight visual treatment.
  return (
    <div className="fixed left-0 right-0 top-0 z-10 h-1 bg-transparent" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div
        className="h-full bg-accent transition-[width] duration-slow ease-out"
        style={{ width: `${percent}%`, opacity: style === "line" ? 0.5 : 1 }}
      />
    </div>
  );
}
