import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Project } from "@shared/types";
import type { ProjectAnalytics, QuestionAnalytics } from "@shared/analytics";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatTile } from "@/components/admin/StatTile";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api/client";
import { formatDuration } from "@shared/utils";

export default function ProjectAnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [analytics, setAnalytics] = useState<ProjectAnalytics | null>(null);

  useEffect(() => {
    if (!id) return;
    api.get<Project>(`/api/projects/${id}`).then(setProject);
    api.get<ProjectAnalytics>(`/api/projects/${id}/analytics`).then(setAnalytics);
  }, [id]);

  return (
    <AdminLayout>
      <Link to={`/admin/projects/${id}`} className="text-sm text-text-secondary hover:text-text-primary">
        ← {project?.name ?? "Project"}
      </Link>
      <h1 className="mt-1 mb-6 text-2xl font-semibold tracking-tight text-text-primary">Analytics</h1>

      {!analytics ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
            <StatTile label="Total Responses" value={String(analytics.totalResponses)} />
            <StatTile label="Completed" value={String(analytics.completedResponses)} />
            <StatTile label="Partial" value={String(analytics.partialResponses)} />
            <StatTile label="Completion Rate" value={`${analytics.completionRate}%`} />
            <StatTile
              label="Avg. Time"
              value={analytics.averageCompletionSeconds ? formatDuration(analytics.averageCompletionSeconds) : "—"}
            />
          </div>

          {analytics.dropoff.length > 0 ? (
            <section className="mt-10">
              <h2 className="mb-3 text-sm font-medium text-text-secondary">Drop-off by question</h2>
              <div className="rounded-xl border border-border bg-surface p-5">
                <div className="space-y-3">
                  {analytics.dropoff.map((d, i) => {
                    const max = analytics.dropoff[0]?.reached || 1;
                    return (
                      <div key={d.questionId} className="flex items-center gap-3 text-sm">
                        <span className="w-6 shrink-0 tabular-nums text-text-tertiary">Q{i + 1}</span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-hover">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${(d.answered / max) * 100}%` }} />
                        </div>
                        <span className="w-28 shrink-0 tabular-nums text-text-tertiary">
                          {d.answered}/{d.reached} answered
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          ) : null}

          <section className="mt-10 space-y-6">
            <h2 className="text-sm font-medium text-text-secondary">Question breakdown</h2>
            {analytics.questions.map((q, i) => (
              <QuestionAnalyticsCard key={q.questionId} index={i} qa={q} />
            ))}
          </section>
        </>
      )}
    </AdminLayout>
  );
}

function QuestionAnalyticsCard({ index, qa }: { index: number; qa: QuestionAnalytics }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5">
      <p className="text-xs font-medium text-text-tertiary">Q{index + 1}</p>
      <p className="mt-1 font-medium text-text-primary">{qa.title}</p>
      <p className="mt-1 text-xs text-text-tertiary">
        {qa.answered} answered · {qa.skipped} skipped
      </p>

      <div className="mt-4">
        {qa.type === "rating" && "stats" in qa && "distribution" in qa.stats ? (
          <RatingBars distribution={qa.stats.distribution} average={qa.stats.average} median={qa.stats.median} />
        ) : null}
        {qa.type === "nps" && "stats" in qa && "score" in qa.stats ? (
          <div className="flex items-center gap-6">
            <div>
              <p className="text-3xl font-semibold tabular-nums text-text-primary">{qa.stats.score}</p>
              <p className="text-xs text-text-tertiary">NPS score</p>
            </div>
            <div className="flex gap-4 text-sm">
              <span className="text-success">{qa.stats.promoters} promoters</span>
              <span className="text-text-tertiary">{qa.stats.passives} passives</span>
              <span className="text-danger">{qa.stats.detractors} detractors</span>
            </div>
          </div>
        ) : null}
        {qa.type === "multiple_choice" && "stats" in qa && Array.isArray(qa.stats) ? (
          <div className="space-y-2">
            {qa.stats.map((opt) => (
              <div key={opt.optionId} className="flex items-center gap-3 text-sm">
                <span className="w-32 shrink-0 truncate text-text-secondary">{opt.label}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-hover">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${opt.percentage}%` }} />
                </div>
                <span className="w-20 shrink-0 text-right tabular-nums text-text-tertiary">
                  {opt.count} ({opt.percentage}%)
                </span>
              </div>
            ))}
          </div>
        ) : null}
        {qa.type === "yes_no" && "stats" in qa && "yes" in qa.stats ? (
          <div className="flex gap-6 text-sm">
            <span className="text-text-secondary">Yes: {qa.stats.yes}</span>
            <span className="text-text-secondary">No: {qa.stats.no}</span>
          </div>
        ) : null}
        {"responses" in qa ? (
          <ul className="max-h-48 space-y-2 overflow-y-auto text-sm text-text-secondary">
            {qa.responses.length === 0 ? (
              <li className="text-text-tertiary">No responses yet.</li>
            ) : (
              qa.responses.slice(0, 20).map((r, i) => (
                <li key={i} className="rounded-md bg-surface-hover px-3 py-2">
                  "{r}"
                </li>
              ))
            )}
          </ul>
        ) : null}
      </div>
    </div>
  );
}

function RatingBars({ distribution, average, median }: { distribution: Record<number, number>; average: number; median: number }) {
  const entries = Object.entries(distribution).map(([k, v]) => [Number(k), v] as const);
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div>
      <div className="mb-3 flex gap-6 text-sm text-text-secondary">
        <span>
          Average: <strong className="text-text-primary">{average}</strong>
        </span>
        <span>
          Median: <strong className="text-text-primary">{median}</strong>
        </span>
      </div>
      <div className="space-y-1.5">
        {entries.map(([value, count]) => (
          <div key={value} className="flex items-center gap-3 text-sm">
            <span className="w-4 shrink-0 tabular-nums text-text-tertiary">{value}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-hover">
              <div className="h-full rounded-full bg-accent" style={{ width: `${(count / max) * 100}%` }} />
            </div>
            <span className="w-6 shrink-0 tabular-nums text-text-tertiary">{count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
