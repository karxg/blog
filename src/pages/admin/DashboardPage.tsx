import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatTile } from "@/components/admin/StatTile";
import { Sparkline } from "@/components/admin/Sparkline";
import { ActivityTimeline } from "@/components/admin/ActivityTimeline";
import { ProjectShowcaseCard } from "@/components/admin/ProjectShowcaseCard";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { api } from "@/lib/api/client";
import { formatDuration } from "@shared/utils";
import type { ThemeConfig } from "@shared/types";

interface OverviewResponse {
  totalProjects: number;
  totalResponses: number;
  completionRate: number;
  averageCompletionSeconds: number | null;
  responsesOverTime: { date: string; count: number }[];
  recentResponses: Array<{ id: string; status: string; started_at: string; project_name: string; project_id: string }>;
  recentProjects: Array<{ id: string; name: string; status: string; slug: string; updated_at: string; theme_config: string; response_count: number; completed_count: number }>;
}

function parseTheme(json: string): ThemeConfig {
  try {
    return JSON.parse(json);
  } catch {
    return {
      preset: "minimal",
      accentColor: "#1a1a18",
      backgroundColor: "#ffffff",
      textColor: "#1a1a18",
      cardColor: "#ffffff",
      buttonStyle: "solid",
      fontPairing: "inter",
      radius: "soft",
      cardStyle: "elevated",
      progressStyle: "bar",
    };
  }
}

function weekOverWeekChange(series: { date: string; count: number }[]): { thisWeek: number; delta: number | null } {
  const last7 = series.slice(-7).reduce((sum, d) => sum + d.count, 0);
  const prev7 = series.slice(-14, -7).reduce((sum, d) => sum + d.count, 0);
  if (prev7 === 0) return { thisWeek: last7, delta: null };
  return { thisWeek: last7, delta: Math.round(((last7 - prev7) / prev7) * 100) };
}

export default function DashboardPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);

  useEffect(() => {
    api.get<OverviewResponse>("/api/analytics/overview").then(setData);
  }, []);

  return (
    <AdminLayout>
      {!data ? (
        <div className="space-y-8">
          <Skeleton className="h-32" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        </div>
      ) : data.totalProjects === 0 ? (
        <>
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Overview</h1>
          </div>
          <EmptyState
            title="No feedback yet."
            description="Create your first feedback experience and share it with someone."
            action={
              <Link to="/admin/projects">
                <Button>Create feedback</Button>
              </Link>
            }
          />
        </>
      ) : (
        <>
          {/* Hero narrative — the headline number carries the story, not a grid of identical tiles. */}
          <section className="mb-10 rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <p className="text-sm text-text-secondary">Across {data.totalProjects} project{data.totalProjects === 1 ? "" : "s"}</p>
                <p
                  className="mt-1 text-5xl font-semibold tracking-tight text-text-primary sm:text-6xl"
                  style={{ fontFamily: "'Fraunces', ui-serif, Georgia, serif" }}
                >
                  {data.totalResponses.toLocaleString()}
                </p>
                <p className="mt-1 text-sm text-text-secondary">
                  {data.totalResponses === 1 ? "response" : "responses"} collected
                  {(() => {
                    const { thisWeek, delta } = weekOverWeekChange(data.responsesOverTime);
                    if (thisWeek === 0) return null;
                    return (
                      <span className="ml-2 text-text-tertiary">
                        · {thisWeek} this week{delta !== null ? ` (${delta >= 0 ? "+" : ""}${delta}% vs last week)` : ""}
                      </span>
                    );
                  })()}
                </p>
              </div>
              {data.responsesOverTime.length >= 2 ? (
                <Sparkline data={data.responsesOverTime.map((d) => d.count)} className="h-12 w-40" />
              ) : null}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-border pt-6 sm:grid-cols-2">
              <StatTile label="Completion Rate" value={`${data.completionRate}%`} hint="of started responses finished" />
              <StatTile
                label="Avg. Completion Time"
                value={data.averageCompletionSeconds ? formatDuration(data.averageCompletionSeconds) : "—"}
                hint="from open to submit"
              />
            </div>
          </section>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px]">
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-medium text-text-secondary">Your projects</h2>
                <Link to="/admin/projects" className="text-sm font-medium text-accent hover:underline">
                  View all
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {data.recentProjects.map((p) => (
                  <ProjectShowcaseCard
                    key={p.id}
                    project={{
                      id: p.id,
                      name: p.name,
                      status: p.status,
                      theme: parseTheme(p.theme_config),
                      response_count: p.response_count,
                      completed_count: p.completed_count,
                    }}
                  />
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-3 text-sm font-medium text-text-secondary">Recent activity</h2>
              <ActivityTimeline items={data.recentResponses} />
            </section>
          </div>
        </>
      )}
    </AdminLayout>
  );
}
