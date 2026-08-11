import { Hono } from "hono";
import type { Env, AppVariables } from "../types";
import { ok, ApiHttpError } from "../lib/http";
import { newId } from "../lib/ids";
import { mapAnswer, mapResponse } from "../lib/mappers";
import { getOwnedProjectOrThrow } from "../lib/projectAccess";
import { requireAuth } from "../middleware/requireAuth";

export const responseRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();
// Scoped (not "*") — mounted at bare "/api"; "*" would expand to "/api/*" and
// shadow the unauthenticated /api/public/* routes too.
responseRoutes.use("/projects/*", requireAuth);
responseRoutes.use("/responses/*", requireAuth);

responseRoutes.get("/projects/:projectId/responses", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("projectId"), user.id);

  const status = c.req.query("status"); // "completed" | "in_progress" | "abandoned"
  const from = c.req.query("from"); // ISO date
  const to = c.req.query("to");
  const limit = Math.min(200, Math.max(1, Number(c.req.query("limit") ?? 50)));
  const offset = Math.max(0, Number(c.req.query("offset") ?? 0));

  const conditions: string[] = ["project_id = ?"];
  const params: unknown[] = [project.id];
  if (status) {
    conditions.push("status = ?");
    params.push(status);
  }
  if (from) {
    conditions.push("started_at >= ?");
    params.push(from);
  }
  if (to) {
    conditions.push("started_at <= ?");
    params.push(to);
  }
  const where = conditions.join(" AND ");

  const { results } = await c.env.DB.prepare(
    `SELECT * FROM responses WHERE ${where} ORDER BY started_at DESC LIMIT ? OFFSET ?`,
  )
    .bind(...params, limit, offset)
    .all();
  const totalRow = await c.env.DB.prepare(`SELECT COUNT(*) AS n FROM responses WHERE ${where}`)
    .bind(...params)
    .first<{ n: number }>();

  return ok(c, {
    responses: (results as Array<Record<string, unknown>>).map((r) => mapResponse(r as never)),
    total: totalRow?.n ?? 0,
  });
});

responseRoutes.get("/responses/:id", async (c) => {
  const user = c.get("user")!;
  const row = await c.env.DB.prepare("SELECT * FROM responses WHERE id = ?").bind(c.req.param("id")).first();
  if (!row) throw new ApiHttpError(404, "NOT_FOUND", "We couldn't find that response.");
  const response = mapResponse(row as never);
  await getOwnedProjectOrThrow(c.env, response.projectId, user.id);

  const answersRes = await c.env.DB.prepare(
    `SELECT a.*, q.position as q_position FROM answers a
     LEFT JOIN questions q ON q.id = a.question_id
     WHERE a.response_id = ? ORDER BY COALESCE(q.position, 999999) ASC`,
  )
    .bind(response.id)
    .all();
  const answers = (answersRes.results as Array<Record<string, unknown>>).map((r) => mapAnswer(r as never));

  return ok(c, { response, answers });
});

responseRoutes.delete("/responses/:id", async (c) => {
  const user = c.get("user")!;
  const row = await c.env.DB.prepare("SELECT * FROM responses WHERE id = ?").bind(c.req.param("id")).first();
  if (!row) throw new ApiHttpError(404, "NOT_FOUND", "We couldn't find that response.");
  const response = mapResponse(row as never);
  await getOwnedProjectOrThrow(c.env, response.projectId, user.id);

  await c.env.DB.batch([
    c.env.DB.prepare("DELETE FROM answers WHERE response_id = ?").bind(response.id),
    c.env.DB.prepare("DELETE FROM responses WHERE id = ?").bind(response.id),
  ]);
  await c.env.DB.prepare(
    "INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id) VALUES (?, ?, 'delete', 'response', ?)",
  )
    .bind(newId("log"), user.id, response.id)
    .run()
    .catch(() => {});
  return ok(c, { deleted: true });
});
