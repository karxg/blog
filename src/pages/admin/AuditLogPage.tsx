import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { api } from "@/lib/api/client";

interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

const ACTION_LABELS: Record<string, string> = {
  login: "Signed in",
  login_failed: "Failed sign-in attempt",
  logout: "Signed out",
  create: "Created",
  update: "Updated",
  publish: "Published",
  pause: "Paused",
  archive: "Archived",
  duplicate: "Duplicated",
  delete: "Deleted",
};

function describe(entry: AuditEntry): string {
  const action = ACTION_LABELS[entry.action] ?? entry.action;
  const name = (entry.metadata?.name as string) || (entry.metadata?.title as string) || null;
  const noun = entry.entityType === "user" ? "" : ` ${entry.entityType}${name ? ` "${name}"` : ""}`;
  return `${action}${noun}`;
}

export default function AuditLogPage() {
  const [entries, setEntries] = useState<AuditEntry[] | null>(null);

  useEffect(() => {
    api.get<{ entries: AuditEntry[]; total: number }>("/api/audit-logs?limit=100").then((res) => setEntries(res.entries));
  }, []);

  return (
    <AdminLayout>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight text-text-primary">Audit log</h1>
      <p className="mb-6 text-sm text-text-secondary">A record of account, project, and question activity.</p>

      {!entries ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12" />
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState title="Nothing logged yet." description="Actions like publishing a project or editing a question will show up here." />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-surface-hover text-left text-text-secondary">
              <tr>
                <th className="px-4 py-3 font-medium">When</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Entity</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id} className="border-b border-border bg-surface last:border-0">
                  <td className="px-4 py-3 text-text-secondary">{new Date(entry.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 text-text-primary">{describe(entry)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-text-tertiary">{entry.entityId}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminLayout>
  );
}
