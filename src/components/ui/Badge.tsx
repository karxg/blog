import { cn } from "@/lib/utils";
import type { ProjectStatus, ResponseStatus } from "@shared/types";

const STATUS_STYLES: Record<string, string> = {
  draft: "bg-surface-hover text-text-secondary",
  published: "bg-success/10 text-success",
  paused: "bg-warning/10 text-warning",
  archived: "bg-border text-text-tertiary",
  completed: "bg-success/10 text-success",
  in_progress: "bg-warning/10 text-warning",
  abandoned: "bg-border text-text-tertiary",
};

const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  paused: "Paused",
  archived: "Archived",
  completed: "Completed",
  in_progress: "In progress",
  abandoned: "Abandoned",
};

export function StatusBadge({ status }: { status: ProjectStatus | ResponseStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium",
        STATUS_STYLES[status] ?? "bg-surface-hover text-text-secondary",
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}
