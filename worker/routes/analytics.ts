import { Hono } from "hono";
import type { Env, AppVariables } from "../types";
import { ok } from "../lib/http";
import { getOwnedProjectOrThrow } from "../lib/projectAccess";
import { requireAuth } from "../middleware/requireAuth";
import { computeProjectAnalytics } from "../lib/analyticsCompute";

export const analyticsRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();
// Scoped (not "*") — mounted at bare "/api"; "*" would expand to "/api/*" and
// shadow the unauthenticated /api/public/* routes too.
analyticsRoutes.use("/projects/*", requireAuth);
analyticsRoutes.use("/analytics/*", requireAuth);

analyticsRoutes.get("/projects/:projectId/analytics", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("projectId"), user.id);
  const analytics = await computeProjectAnalytics(c.env, project.id);
  return ok(c, analytics);
});

// Dashboard-wide overview across all of the admin's projects.
analyticsRoutes.get("/analytics/overview", async (c) => {
  const user = c.get("user")!;
  const projectsRow = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM projects WHERE owner_id = ?")
    .bind(user.id)
    .first<{ n: number }>();

  const summary = await c.env.DB.prepare(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) AS completed,
       AVG(CASE WHEN r.status = 'completed' THEN (julianday(r.completed_at) - julianday(r.started_at)) * 86400 END) AS avg_seconds
     FROM responses r JOIN projects p ON p.id = r.project_id WHERE p.owner_id = ?`,
  )
    .bind(user.id)
    .first<{ total: number; completed: number; avg_seconds: number | null }>();

  const timeSeriesRes = await c.env.DB.prepare(
    `SELECT date(r.started_at) AS d, COUNT(*) AS n FROM responses r JOIN projects p ON p.id = r.project_id
     WHERE p.owner_id = ? GROUP BY date(r.started_at) ORDER BY d ASC LIMIT 30`,
  )
    .bind(user.id)
    .all<{ d: string; n: number }>();

  const recentResponses = await c.env.DB.prepare(
    `SELECT r.id, r.status, r.started_at, r.completed_at, p.name AS project_name, p.id AS project_id
     FROM responses r JOIN projects p ON p.id = r.project_id
     WHERE p.owner_id = ? ORDER BY r.started_at DESC LIMIT 10`,
  )
    .bind(user.id)
    .all();

  const recentProjects = await c.env.DB.prepare(
    `SELECT p.*,
       (SELECT COUNT(*) FROM responses r WHERE r.project_id = p.id) AS response_count,
       (SELECT COUNT(*) FROM responses r WHERE r.project_id = p.id AND r.status = 'completed') AS completed_count
     FROM projects p WHERE p.owner_id = ? ORDER BY p.updated_at DESC LIMIT 6`,
  )
    .bind(user.id)
    .all();

  const total = summary?.total ?? 0;
  const completed = summary?.completed ?? 0;

  return ok(c, {
    totalProjects: projectsRow?.n ?? 0,
    totalResponses: total,
    completionRate: total === 0 ? 0 : Math.round((completed / total) * 100),
    averageCompletionSeconds: summary?.avg_seconds ?? null,
    responsesOverTime: (timeSeriesRes.results ?? []).map((r) => ({ date: r.d, count: r.n })),
    recentResponses: recentResponses.results,
    recentProjects: recentProjects.results,
  });
});
