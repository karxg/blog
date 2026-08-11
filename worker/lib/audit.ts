import type { Env } from "../types";
import { newId } from "./ids";

export type AuditAction =
  | "login"
  | "login_failed"
  | "logout"
  | "create"
  | "update"
  | "publish"
  | "pause"
  | "archive"
  | "duplicate"
  | "delete";

export type AuditEntityType = "user" | "project" | "question" | "response";

/**
 * Best-effort audit trail write — never blocks or fails the calling request
 * (mirrors the .catch(() => {}) pattern already used at every existing call
 * site in auth.ts/projects.ts/responses.ts).
 */
export async function logAudit(
  env: Env,
  params: {
    userId: string | null;
    action: AuditAction;
    entityType: AuditEntityType;
    entityId: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  await env.DB.prepare(
    "INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, metadata_json) VALUES (?, ?, ?, ?, ?, ?)",
  )
    .bind(
      newId("log"),
      params.userId,
      params.action,
      params.entityType,
      params.entityId,
      params.metadata ? JSON.stringify(params.metadata) : null,
    )
    .run()
    .catch(() => {});
}
