import { Link } from "react-router-dom";
import { StatusBadge } from "@/components/ui/Badge";

interface ActivityItem {
  id: string;
  status: string;
  started_at: string;
  project_name: string;
  project_id: string;
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function ActivityTimeline({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return <p className="text-sm text-text-tertiary">No responses yet — once someone submits feedback, it'll show up here.</p>;
  }

  return (
    <ol className="relative space-y-5 border-l border-border pl-5">
      {items.map((item) => (
        <li key={item.id} className="relative">
          <span
            className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-accent"
            aria-hidden
          />
          <Link
            to={`/admin/projects/${item.project_id}/responses`}
            className="group flex items-center justify-between gap-3 rounded-lg px-2 py-1.5 -mx-2 transition-colors hover:bg-surface-hover"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-text-primary">{item.project_name}</span>
              <span className="text-xs text-text-tertiary">{timeAgo(item.started_at)}</span>
            </span>
            <StatusBadge status={item.status as never} />
          </Link>
        </li>
      ))}
    </ol>
  );
}
