import { Hono } from "hono";
import type { Env, AppVariables } from "../types";
import { ok } from "../lib/http";
import { requireAuth } from "../middleware/requireAuth";

export const auditRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();
auditRoutes.use("/audit-logs", requireAuth);

interface AuditLogRow {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata_json: string | null;
  created_at: string;
}

auditRoutes.get("/audit-logs", async (c) => {
  const user = c.get("user")!;
  const limit = Math.min(200, Math.max(1, Number(c.req.query("limit") ?? 50)));
  const offset = Math.max(0, Number(c.req.query("offset") ?? 0));

  // Single-admin V1: show this admin's own actions plus system-level events
  // (e.g. failed logins) that aren't tied to a signed-in user yet.
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM audit_logs WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT ? OFFSET ?`,
  )
    .bind(user.id, limit, offset)
    .all<AuditLogRow>();

  const totalRow = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM audit_logs WHERE user_id = ? OR user_id IS NULL`)
    .bind(user.id)
    .first<{ n: number }>();

  const entries = (results ?? []).map((r) => ({
    id: r.id,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    metadata: r.metadata_json ? safeParseJson(r.metadata_json) : null,
    createdAt: r.created_at,
  }));

  return ok(c, { entries, total: totalRow?.n ?? 0 });
});

function safeParseJson(json: string): Record<string, unknown> | null {
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}
