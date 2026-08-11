import { Hono } from "hono";
import { createQuestionSchema, updateQuestionSchema, reorderQuestionsSchema } from "@shared/validation";
import { getQuestionTypeDef } from "@shared/questionTypes";
import type { Env, AppVariables } from "../types";
import { ok, fail } from "../lib/http";
import { newId, nowIso } from "../lib/ids";
import { mapQuestion } from "../lib/mappers";
import { getOwnedProjectOrThrow } from "../lib/projectAccess";
import { getOwnedQuestionOrThrow } from "../lib/questionAccess";
import { requireAuth } from "../middleware/requireAuth";
import { logAudit } from "../lib/audit";

export const questionRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();
// Scoped (not "*") — this router is mounted at bare "/api", and a blanket "*" here
// would expand to "/api/*" and shadow the unauthenticated /api/public/* routes too.
questionRoutes.use("/projects/*", requireAuth);
questionRoutes.use("/questions/*", requireAuth);

questionRoutes.get("/projects/:projectId/questions", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("projectId"), user.id);
  const { results } = await c.env.DB.prepare("SELECT * FROM questions WHERE project_id = ? ORDER BY position ASC")
    .bind(project.id)
    .all();
  return ok(c, (results as Array<Record<string, unknown>>).map((r) => mapQuestion(r as never)));
});

questionRoutes.post("/projects/:projectId/questions", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("projectId"), user.id);
  const body = await c.req.json().catch(() => null);
  const parsed = createQuestionSchema.safeParse(body);
  if (!parsed.success) return fail(c, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid question.");

  const typeDef = getQuestionTypeDef(parsed.data.type);
  const countRow = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM questions WHERE project_id = ?")
    .bind(project.id)
    .first<{ n: number }>();
  const position = countRow?.n ?? 0;
  const id = newId("q");
  const now = nowIso();
  const config = { ...typeDef.defaultConfig, ...(parsed.data.config ?? {}) };

  await c.env.DB.prepare(
    `INSERT INTO questions (id, project_id, position, type, title, description, required, config_json, logic_json, internal_notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      project.id,
      position,
      parsed.data.type,
      parsed.data.title,
      parsed.data.description ?? null,
      parsed.data.required ? 1 : 0,
      JSON.stringify(config),
      parsed.data.logic ? JSON.stringify(parsed.data.logic) : null,
      parsed.data.internalNotes ?? null,
      now,
      now,
    )
    .run();

  await c.env.DB.prepare("UPDATE projects SET updated_at = ? WHERE id = ?").bind(now, project.id).run();
  await logAudit(c.env, {
    userId: user.id,
    action: "create",
    entityType: "question",
    entityId: id,
    metadata: { projectId: project.id, type: parsed.data.type, title: parsed.data.title },
  });

  const row = await c.env.DB.prepare("SELECT * FROM questions WHERE id = ?").bind(id).first();
  return ok(c, mapQuestion(row as never), 201);
});

questionRoutes.post("/projects/:projectId/questions/reorder", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("projectId"), user.id);
  const body = await c.req.json().catch(() => null);
  const parsed = reorderQuestionsSchema.safeParse(body);
  if (!parsed.success) return fail(c, 400, "VALIDATION_ERROR", "Invalid order.");

  const existing = await c.env.DB.prepare("SELECT id FROM questions WHERE project_id = ?").bind(project.id).all();
  const existingIds = new Set((existing.results as Array<{ id: string }>).map((r) => r.id));
  const requestedIds = new Set(parsed.data.order);
  if (existingIds.size !== requestedIds.size || [...existingIds].some((id) => !requestedIds.has(id))) {
    return fail(c, 400, "VALIDATION_ERROR", "The question list doesn't match — please refresh and try again.");
  }

  const now = nowIso();
  const statements = parsed.data.order.map((id, index) =>
    c.env.DB.prepare("UPDATE questions SET position = ?, updated_at = ? WHERE id = ? AND project_id = ?").bind(
      index,
      now,
      id,
      project.id,
    ),
  );
  await c.env.DB.batch(statements);
  return ok(c, { reordered: true });
});

questionRoutes.patch("/questions/:id", async (c) => {
  const user = c.get("user")!;
  const question = await getOwnedQuestionOrThrow(c.env, c.req.param("id"), user.id);
  const body = await c.req.json().catch(() => null);
  const parsed = updateQuestionSchema.safeParse(body);
  if (!parsed.success) return fail(c, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid question.");
  const data = parsed.data;

  const nextConfig = data.config ? { ...question.config, ...data.config } : question.config;

  await c.env.DB.prepare(
    `UPDATE questions SET type = ?, title = ?, description = ?, required = ?, config_json = ?, logic_json = ?, internal_notes = ?, updated_at = ?
     WHERE id = ?`,
  )
    .bind(
      data.type ?? question.type,
      data.title ?? question.title,
      data.description !== undefined ? data.description : question.description,
      data.required !== undefined ? (data.required ? 1 : 0) : question.required ? 1 : 0,
      JSON.stringify(nextConfig),
      data.logic !== undefined ? (data.logic ? JSON.stringify(data.logic) : null) : question.logic ? JSON.stringify(question.logic) : null,
      data.internalNotes !== undefined ? data.internalNotes : question.internalNotes,
      nowIso(),
      question.id,
    )
    .run();

  await logAudit(c.env, { userId: user.id, action: "update", entityType: "question", entityId: question.id, metadata: { projectId: question.projectId } });

  const row = await c.env.DB.prepare("SELECT * FROM questions WHERE id = ?").bind(question.id).first();
  return ok(c, mapQuestion(row as never));
});

questionRoutes.delete("/questions/:id", async (c) => {
  const user = c.get("user")!;
  const question = await getOwnedQuestionOrThrow(c.env, c.req.param("id"), user.id);
  // Answers are NOT deleted here — question_id is ON DELETE SET NULL, and each answer
  // carries a question_snapshot_json, so historical responses stay interpretable even
  // after the live question is gone (PRD section 64).
  await c.env.DB.prepare("DELETE FROM questions WHERE id = ?").bind(question.id).run();
  // Close position gaps for the remaining questions.
  const { results } = await c.env.DB.prepare("SELECT id FROM questions WHERE project_id = ? ORDER BY position ASC")
    .bind(question.projectId)
    .all();
  const now = nowIso();
  const statements = (results as Array<{ id: string }>).map((r, i) =>
    c.env.DB.prepare("UPDATE questions SET position = ?, updated_at = ? WHERE id = ?").bind(i, now, r.id),
  );
  if (statements.length > 0) await c.env.DB.batch(statements);
  await logAudit(c.env, {
    userId: user.id,
    action: "delete",
    entityType: "question",
    entityId: question.id,
    metadata: { projectId: question.projectId, title: question.title },
  });
  return ok(c, { deleted: true });
});

questionRoutes.post("/questions/:id/duplicate", async (c) => {
  const user = c.get("user")!;
  const question = await getOwnedQuestionOrThrow(c.env, c.req.param("id"), user.id);
  const countRow = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM questions WHERE project_id = ?")
    .bind(question.projectId)
    .first<{ n: number }>();
  const position = countRow?.n ?? 0;
  const id = newId("q");
  const now = nowIso();

  await c.env.DB.prepare(
    `INSERT INTO questions (id, project_id, position, type, title, description, required, config_json, logic_json, internal_notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      question.projectId,
      position,
      question.type,
      `${question.title} (Copy)`,
      question.description,
      question.required ? 1 : 0,
      JSON.stringify(question.config),
      question.logic ? JSON.stringify(question.logic) : null,
      question.internalNotes,
      now,
      now,
    )
    .run();

  await logAudit(c.env, {
    userId: user.id,
    action: "duplicate",
    entityType: "question",
    entityId: id,
    metadata: { projectId: question.projectId, sourceQuestionId: question.id },
  });

  const row = await c.env.DB.prepare("SELECT * FROM questions WHERE id = ?").bind(id).first();
  return ok(c, mapQuestion(row as never), 201);
});
