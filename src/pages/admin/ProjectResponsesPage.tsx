import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import type { Project, ResponseRecord, Answer } from "@shared/types";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { api } from "@/lib/api/client";
import { formatDuration } from "@shared/utils";

export default function ProjectResponsesPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [responses, setResponses] = useState<ResponseRecord[] | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResponseRecord | null>(null);

  useEffect(() => {
    if (!id) return;
    api.get<Project>(`/api/projects/${id}`).then(setProject);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const qs = statusFilter ? `?status=${statusFilter}` : "";
    api.get<{ responses: ResponseRecord[]; total: number }>(`/api/projects/${id}/responses${qs}`).then((res) => setResponses(res.responses));
  }, [id, statusFilter]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    await api.del(`/api/responses/${deleteTarget.id}`);
    setResponses((prev) => prev?.filter((r) => r.id !== deleteTarget.id) ?? null);
    setDeleteTarget(null);
    if (selectedId === deleteTarget.id) setSelectedId(null);
  }

  return (
    <AdminLayout>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to={`/admin/projects/${id}`} className="text-sm text-text-secondary hover:text-text-primary">
            ← {project?.name ?? "Project"}
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text-primary">Responses</h1>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-border-strong bg-surface px-3 text-sm"
          >
            <option value="">All statuses</option>
            <option value="completed">Completed</option>
            <option value="in_progress">In progress</option>
          </select>
          <a href={`/api/projects/${id}/export.csv`}>
            <Button variant="secondary">Export CSV</Button>
          </a>
        </div>
      </div>

      {!responses ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-14" />
          ))}
        </div>
      ) : responses.length === 0 ? (
        <EmptyState title="No responses yet." description="Once someone submits feedback, it'll show up here." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-surface-hover text-left text-text-secondary">
              <tr>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Started</th>
                <th className="px-4 py-3 font-medium">Completion time</th>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {responses.map((r) => (
                <tr key={r.id} className="border-b border-border bg-surface last:border-0">
                  <td className="px-4 py-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{new Date(r.startedAt).toLocaleString()}</td>
                  <td className="px-4 py-3 tabular-nums text-text-secondary">
                    {r.completedAt ? formatDuration((new Date(r.completedAt).getTime() - new Date(r.startedAt).getTime()) / 1000) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => setSelectedId(r.id)}>
                        View
                      </Button>
                      <Button size="sm" variant="ghost" className="text-danger hover:bg-danger/10" onClick={() => setDeleteTarget(r)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedId ? <ResponseDetailDrawer responseId={selectedId} onClose={() => setSelectedId(null)} /> : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete this response?"
        description="This will permanently delete the response and all of its answers. This can't be undone."
        confirmLabel="Delete"
        danger
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </AdminLayout>
  );
}

function ResponseDetailDrawer({ responseId, onClose }: { responseId: string; onClose: () => void }) {
  const [data, setData] = useState<{ response: ResponseRecord; answers: Answer[] } | null>(null);

  useEffect(() => {
    api.get<{ response: ResponseRecord; answers: Answer[] }>(`/api/responses/${responseId}`).then(setData);
  }, [responseId]);

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/30 animate-fade-in" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex h-full w-full max-w-lg flex-col bg-surface shadow-2xl animate-rise-in">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-lg font-semibold text-text-primary">Response detail</h2>
          <button onClick={onClose} aria-label="Close" className="text-text-tertiary hover:text-text-primary">
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {!data ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : (
            <>
              <dl className="mb-6 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-text-tertiary">Response ID</dt>
                  <dd className="mt-0.5 font-mono text-xs text-text-secondary">{data.response.id}</dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Status</dt>
                  <dd className="mt-0.5">
                    <StatusBadge status={data.response.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Submitted</dt>
                  <dd className="mt-0.5 text-text-secondary">{data.response.completedAt ? new Date(data.response.completedAt).toLocaleString() : "—"}</dd>
                </div>
                <div>
                  <dt className="text-text-tertiary">Completion time</dt>
                  <dd className="mt-0.5 text-text-secondary">
                    {data.response.completedAt
                      ? formatDuration((new Date(data.response.completedAt).getTime() - new Date(data.response.startedAt).getTime()) / 1000)
                      : "—"}
                  </dd>
                </div>
              </dl>

              {data.response.metadata && Object.keys(data.response.metadata).length > 0 ? (
                <div className="mb-6">
                  <p className="mb-2 text-xs font-medium text-text-tertiary">Captured metadata</p>
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(data.response.metadata).map(([key, value]) => (
                      <span key={key} className="rounded-full bg-surface-hover px-2.5 py-1 text-xs text-text-secondary">
                        <span className="font-medium text-text-primary">{key}</span>: {String(value)}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="space-y-4">
                {data.answers.map((a, i) => {
                  const typeDef = getQuestionTypeDef(a.questionSnapshot.type);
                  return (
                    <div key={a.id} className="rounded-lg border border-border p-4">
                      <p className="text-xs font-medium text-text-tertiary">Q{i + 1}</p>
                      <p className="mt-1 font-medium text-text-primary">{a.questionSnapshot.title}</p>
                      <p className="mt-1.5 text-text-secondary">
                        {typeDef.display({ valueText: a.valueText, valueNumber: a.valueNumber, valueJson: a.valueJson }, a.questionSnapshot.config)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
