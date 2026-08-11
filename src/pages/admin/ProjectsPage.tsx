import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { ProjectWithStats } from "@shared/types";
import { PROJECT_TEMPLATES } from "@shared/templates";
import { cn } from "@/lib/utils";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { api, ApiClientError } from "@/lib/api/client";

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectWithStats[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ProjectWithStats | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const navigate = useNavigate();

  function load() {
    api.get<ProjectWithStats[]>("/api/projects").then(setProjects);
  }

  useEffect(load, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreateLoading(true);
    setCreateError(null);
    try {
      const project = await api.post<ProjectWithStats>("/api/projects", {
        name: newName.trim(),
        templateId: templateId ?? undefined,
      });
      navigate(`/admin/projects/${project.id}`);
    } catch (err) {
      setCreateError(err instanceof ApiClientError ? err.message : "Couldn't create the project. Please try again.");
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleDuplicate(p: ProjectWithStats) {
    setBusyId(p.id);
    try {
      await api.post(`/api/projects/${p.id}/duplicate`);
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggleStatus(p: ProjectWithStats) {
    setBusyId(p.id);
    try {
      const action = p.status === "published" ? "pause" : "publish";
      await api.post(`/api/projects/${p.id}/${action}`);
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleArchive(p: ProjectWithStats) {
    setBusyId(p.id);
    try {
      await api.post(`/api/projects/${p.id}/archive`);
      load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyLink(p: ProjectWithStats) {
    const url = `${window.location.origin}/f/${p.slug}`;
    await navigator.clipboard.writeText(url).catch(() => {});
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleteLoading(true);
    try {
      await api.del(`/api/projects/${pendingDelete.id}`);
      setPendingDelete(null);
      load();
    } finally {
      setDeleteLoading(false);
    }
  }

  return (
    <AdminLayout>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Projects</h1>
        {!creating ? <Button onClick={() => setCreating(true)}>Create feedback</Button> : null}
      </div>

      {creating ? (
        <form onSubmit={handleCreate} className="mb-8 space-y-4 rounded-xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[240px] flex-1">
              <label htmlFor="project-name" className="mb-1.5 block text-sm font-medium text-text-secondary">
                Project name
              </label>
              <Input
                id="project-name"
                autoFocus
                placeholder="e.g. Workshop Feedback"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <Button type="submit" loading={createLoading}>
              Create
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setCreating(false);
                setTemplateId(null);
              }}
            >
              Cancel
            </Button>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium text-text-secondary">Start from a template (optional)</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTemplateId(null)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                  templateId === null ? "border-accent bg-accent/[0.08] text-text-primary" : "border-border-strong text-text-secondary hover:bg-surface-hover",
                )}
              >
                Blank
              </button>
              {PROJECT_TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTemplateId(t.id)}
                  title={t.description}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
                    templateId === t.id ? "border-accent bg-accent/[0.08] text-text-primary" : "border-border-strong text-text-secondary hover:bg-surface-hover",
                  )}
                >
                  {t.name}
                </button>
              ))}
            </div>
            {templateId ? (
              <p className="mt-1.5 text-xs text-text-tertiary">{PROJECT_TEMPLATES.find((t) => t.id === templateId)?.description}</p>
            ) : null}
          </div>

          {createError ? <p className="text-sm text-danger">{createError}</p> : null}
        </form>
      ) : null}

      {!projects ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-16" />
          ))}
        </div>
      ) : projects.length === 0 && !creating ? (
        <EmptyState
          title="No feedback yet."
          description="Create your first feedback experience and share it with someone."
          action={<Button onClick={() => setCreating(true)}>Create feedback</Button>}
        />
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border border-border sm:block">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-surface-hover text-left text-text-secondary">
                <tr>
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Responses</th>
                  <th className="px-4 py-3 font-medium">Completion</th>
                  <th className="px-4 py-3 font-medium">Updated</th>
                  <th className="px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id} className="border-b border-border bg-surface last:border-0">
                    <td className="px-4 py-3">
                      <Link to={`/admin/projects/${p.id}`} className="font-medium text-text-primary hover:underline">
                        {p.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3 tabular-nums text-text-secondary">{p.responseCount}</td>
                    <td className="px-4 py-3 tabular-nums text-text-secondary">{p.completionRate}%</td>
                    <td className="px-4 py-3 text-text-secondary">{new Date(p.updatedAt).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <ProjectActions
                        project={p}
                        busy={busyId === p.id}
                        onDuplicate={() => handleDuplicate(p)}
                        onToggleStatus={() => handleToggleStatus(p)}
                        onArchive={() => handleArchive(p)}
                        onDelete={() => setPendingDelete(p)}
                        onCopyLink={() => handleCopyLink(p)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="space-y-3 sm:hidden">
            {projects.map((p) => (
              <div key={p.id} className="rounded-xl border border-border bg-surface p-4">
                <div className="flex items-center justify-between">
                  <Link to={`/admin/projects/${p.id}`} className="font-medium text-text-primary">
                    {p.name}
                  </Link>
                  <StatusBadge status={p.status} />
                </div>
                <p className="mt-1 text-sm text-text-secondary">
                  {p.responseCount} responses · {p.completionRate}% completion
                </p>
                <div className="mt-3">
                  <ProjectActions
                    project={p}
                    busy={busyId === p.id}
                    onDuplicate={() => handleDuplicate(p)}
                    onToggleStatus={() => handleToggleStatus(p)}
                    onArchive={() => handleArchive(p)}
                    onDelete={() => setPendingDelete(p)}
                    onCopyLink={() => handleCopyLink(p)}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Delete "${pendingDelete?.name}"?`}
        description="This will permanently delete the project and its responses. This can't be undone."
        confirmLabel="Delete"
        danger
        loading={deleteLoading}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </AdminLayout>
  );
}

function ProjectActions({
  project,
  busy,
  onDuplicate,
  onToggleStatus,
  onArchive,
  onDelete,
  onCopyLink,
}: {
  project: ProjectWithStats;
  busy: boolean;
  onDuplicate: () => void;
  onToggleStatus: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onCopyLink: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Link to={`/admin/projects/${project.id}`}>
        <Button size="sm" variant="ghost">
          Edit
        </Button>
      </Link>
      <Link to={`/preview/${project.id}`}>
        <Button size="sm" variant="ghost">
          Preview
        </Button>
      </Link>
      <Link to={`/admin/projects/${project.id}/responses`}>
        <Button size="sm" variant="ghost">
          Responses
        </Button>
      </Link>
      {project.status === "published" ? (
        <Button size="sm" variant="ghost" onClick={onCopyLink}>
          Copy link
        </Button>
      ) : null}
      {project.status === "published" || project.status === "paused" ? (
        <Button size="sm" variant="ghost" onClick={onToggleStatus} disabled={busy}>
          {project.status === "published" ? "Pause" : "Publish"}
        </Button>
      ) : project.status === "draft" ? (
        <Button size="sm" variant="ghost" onClick={onToggleStatus} disabled={busy}>
          Publish
        </Button>
      ) : null}
      <Button size="sm" variant="ghost" onClick={onDuplicate} disabled={busy}>
        Duplicate
      </Button>
      {project.status !== "archived" ? (
        <Button size="sm" variant="ghost" onClick={onArchive} disabled={busy}>
          Archive
        </Button>
      ) : null}
      <Button size="sm" variant="ghost" className="text-danger hover:bg-danger/10" onClick={onDelete}>
        Delete
      </Button>
    </div>
  );
}
