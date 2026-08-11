import { Link } from "react-router-dom";
import type { ThemeConfig } from "@shared/types";
import { StatusBadge } from "@/components/ui/Badge";

interface ShowcaseProject {
  id: string;
  name: string;
  status: string;
  theme: ThemeConfig;
  response_count?: number;
  completed_count?: number;
}

/** Shows each project's own theme as a small swatch strip — the dashboard should reflect that every questionnaire has its own look, not just list names in a table. */
export function ProjectShowcaseCard({ project }: { project: ShowcaseProject }) {
  const responses = project.response_count ?? 0;
  const completed = project.completed_count ?? 0;
  const rate = responses === 0 ? 0 : Math.round((completed / responses) * 100);

  return (
    <Link
      to={`/admin/projects/${project.id}`}
      className="group block overflow-hidden rounded-xl border border-border bg-surface transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lg"
    >
      <div
        className="flex h-16 items-center gap-2 px-4"
        style={{ background: project.theme.backgroundColor }}
      >
        <span
          className="h-8 w-8 rounded-full border border-black/5"
          style={{ background: project.theme.accentColor }}
          aria-hidden
        />
        <span
          className="h-6 flex-1 rounded-md"
          style={{
            background: project.theme.cardColor,
            border: project.theme.cardStyle === "outlined" ? `1.5px solid ${project.theme.accentColor}` : "1px solid rgba(0,0,0,0.06)",
          }}
          aria-hidden
        />
      </div>
      <div className="p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-medium text-text-primary">{project.name}</span>
          <StatusBadge status={project.status as never} />
        </div>
        <p className="mt-1 text-sm text-text-tertiary">
          {responses === 0 ? "No responses yet" : `${responses} responses · ${rate}% completed`}
        </p>
      </div>
    </Link>
  );
}
