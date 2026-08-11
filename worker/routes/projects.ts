import { Hono, type Context } from "hono";
import { createProjectSchema, updateProjectSchema } from "@shared/validation";
import type { Env, AppVariables } from "../types";
import { ok, fail } from "../lib/http";
import { newId, nowIso } from "../lib/ids";
import { slugify } from "@shared/utils";
import { getTemplate } from "@shared/templates";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { mapProject, mapQuestion, DEFAULT_THEME, DEFAULT_SETTINGS } from "../lib/mappers";
import { getOwnedProjectOrThrow } from "../lib/projectAccess";
import { requireAuth } from "../middleware/requireAuth";
import { logAudit } from "../lib/audit";

export const projectRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();
projectRoutes.use("*", requireAuth);

async function ensureUniqueSlug(env: Env, base: string): Promise<string> {
  const root = slugify(base) || "feedback";
  let candidate = root;
  let suffix = 0;
  // Small bounded loop — collisions are rare with a random owner-scoped set of projects.
  while (suffix < 50) {
    const existing = await env.DB.prepare("SELECT 1 FROM projects WHERE slug = ?").bind(candidate).first();
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${root}-${suffix}`;
  }
  return `${root}-${newId("x").slice(-6)}`;
}

projectRoutes.get("/", async (c) => {
  const user = c.get("user")!;
  const { results } = await c.env.DB.prepare(
    `SELECT p.*,
       (SELECT COUNT(*) FROM responses r WHERE r.project_id = p.id) AS response_count,
       (SELECT COUNT(*) FROM responses r WHERE r.project_id = p.id AND r.status = 'completed') AS completed_count
     FROM projects p WHERE p.owner_id = ? ORDER BY p.updated_at DESC`,
  )
    .bind(user.id)
    .all();

  const projects = (results as Array<Record<string, unknown>>).map((row) => {
    const project = mapProject(row as never);
    const responseCount = Number(row.response_count ?? 0);
    const completedCount = Number(row.completed_count ?? 0);
    return {
      ...project,
      responseCount,
      completedCount,
      completionRate: responseCount === 0 ? 0 : Math.round((completedCount / responseCount) * 100),
    };
  });

  return ok(c, projects);
});

projectRoutes.post("/", async (c) => {
  const user = c.get("user")!;
  const body = await c.req.json().catch(() => null);
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) return fail(c, 400, "VALIDATION_ERROR", "Give your feedback project a name.");

  const id = newId("proj");
  const slug = await ensureUniqueSlug(c.env, parsed.data.name);
  const now = nowIso();

  await c.env.DB.prepare(
    `INSERT INTO projects (id, owner_id, name, description, public_title, public_description, slug, status, theme_config, settings_json, created_at, updated_at)
     VALUES (?, ?, ?, NULL, ?, NULL, ?, 'draft', ?, ?, ?, ?)`,
  )
    .bind(id, user.id, parsed.data.name, parsed.data.name, slug, JSON.stringify(DEFAULT_THEME), JSON.stringify(DEFAULT_SETTINGS), now, now)
    .run();

  if (parsed.data.templateId) {
    const template = getTemplate(parsed.data.templateId);
    if (template) {
      const statements = template.questions.map((tq, position) => {
        const typeDef = getQuestionTypeDef(tq.type);
        const config = { ...typeDef.defaultConfig, ...(tq.config ?? {}) };
        return c.env.DB.prepare(
          `INSERT INTO questions (id, project_id, position, type, title, description, required, config_json, logic_json, internal_notes, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, ?, ?)`,
        ).bind(newId("q"), id, position, tq.type, tq.title, tq.description ?? null, tq.required ? 1 : 0, JSON.stringify(config), now, now);
      });
      if (statements.length > 0) await c.env.DB.batch(statements);
    }
  }

  await logAudit(c.env, {
    userId: user.id,
    action: "create",
    entityType: "project",
    entityId: id,
    metadata: { name: parsed.data.name, templateId: parsed.data.templateId ?? null },
  });

  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(id).first();
  return ok(c, mapProject(row as never), 201);
});

projectRoutes.get("/:id", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("id"), user.id);
  return ok(c, project);
});

projectRoutes.patch("/:id", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("id"), user.id);
  const body = await c.req.json().catch(() => null);
  const parsed = updateProjectSchema.safeParse(body);
  if (!parsed.success) return fail(c, 400, "VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid input.");
  const data = parsed.data;

  if (data.slug && data.slug !== project.slug) {
    const existing = await c.env.DB.prepare("SELECT 1 FROM projects WHERE slug = ? AND id != ?")
      .bind(data.slug, project.id)
      .first();
    if (existing) return fail(c, 409, "SLUG_TAKEN", "That URL is already taken. Try a different one.");
  }

  const nextTheme = data.theme ? { ...project.theme, ...data.theme } : project.theme;
  const nextSettings = data.settings ? { ...project.settings, ...data.settings } : project.settings;

  await c.env.DB.prepare(
    `UPDATE projects SET
       name = ?, description = ?, public_title = ?, public_description = ?, slug = ?, status = ?,
       theme_config = ?, settings_json = ?, updated_at = ?
     WHERE id = ?`,
  )
    .bind(
      data.name ?? project.name,
      data.description !== undefined ? data.description : project.description,
      data.publicTitle ?? project.publicTitle,
      data.publicDescription !== undefined ? data.publicDescription : project.publicDescription,
      data.slug ?? project.slug,
      data.status ?? project.status,
      JSON.stringify(nextTheme),
      JSON.stringify(nextSettings),
      nowIso(),
      project.id,
    )
    .run();

  await logAudit(c.env, { userId: user.id, action: "update", entityType: "project", entityId: project.id });

  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(project.id).first();
  return ok(c, mapProject(row as never));
});

projectRoutes.delete("/:id", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("id"), user.id);
  // Explicit cascade rather than relying solely on FK ON DELETE CASCADE, since D1's
  // foreign-key enforcement can vary — this guarantees no orphaned rows either way.
  await c.env.DB.batch([
    c.env.DB.prepare(
      "DELETE FROM answers WHERE response_id IN (SELECT id FROM responses WHERE project_id = ?)",
    ).bind(project.id),
    c.env.DB.prepare("DELETE FROM responses WHERE project_id = ?").bind(project.id),
    c.env.DB.prepare("DELETE FROM questions WHERE project_id = ?").bind(project.id),
    c.env.DB.prepare("DELETE FROM projects WHERE id = ?").bind(project.id),
  ]);
  await logAudit(c.env, { userId: user.id, action: "delete", entityType: "project", entityId: project.id, metadata: { name: project.name } });
  return ok(c, { deleted: true });
});

async function setStatus(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  allowedFrom: string[],
  nextStatus: string,
) {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("id")!, user.id);
  if (!allowedFrom.includes(project.status)) {
    return fail(c, 409, "INVALID_STATUS_TRANSITION", `Can't move a ${project.status} project to ${nextStatus}.`);
  }
  const publishedAt = nextStatus === "published" && !project.publishedAt ? nowIso() : undefined;
  await c.env.DB.prepare(
    `UPDATE projects SET status = ?, updated_at = ?${publishedAt ? ", published_at = ?" : ""} WHERE id = ?`,
  )
    .bind(...(publishedAt ? [nextStatus, nowIso(), publishedAt, project.id] : [nextStatus, nowIso(), project.id]))
    .run();
  const STATUS_TO_ACTION = { published: "publish", paused: "pause", archived: "archive" } as const;
  await logAudit(c.env, {
    userId: user.id,
    action: STATUS_TO_ACTION[nextStatus as keyof typeof STATUS_TO_ACTION],
    entityType: "project",
    entityId: project.id,
    metadata: { from: project.status, to: nextStatus },
  });
  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(project.id).first();
  return ok(c, mapProject(row as never));
}

projectRoutes.post("/:id/publish", (c) => setStatus(c, ["draft", "paused"], "published"));
projectRoutes.post("/:id/pause", (c) => setStatus(c, ["published"], "paused"));
projectRoutes.post("/:id/archive", (c) => setStatus(c, ["draft", "published", "paused"], "archived"));

projectRoutes.post("/:id/duplicate", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("id"), user.id);
  const questionsRes = await c.env.DB.prepare("SELECT * FROM questions WHERE project_id = ? ORDER BY position ASC")
    .bind(project.id)
    .all();
  const questions = (questionsRes.results as Array<Record<string, unknown>>).map((r) => mapQuestion(r as never));

  const newProjectId = newId("proj");
  const slug = await ensureUniqueSlug(c.env, `${project.name}-copy`);
  const now = nowIso();

  await c.env.DB.prepare(
    `INSERT INTO projects (id, owner_id, name, description, public_title, public_description, slug, status, theme_config, settings_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)`,
  )
    .bind(
      newProjectId,
      user.id,
      `${project.name} (Copy)`,
      project.description,
      project.publicTitle,
      project.publicDescription,
      slug,
      JSON.stringify(project.theme),
      JSON.stringify(project.settings),
      now,
      now,
    )
    .run();

  const statements = questions.map((q) =>
    c.env.DB.prepare(
      `INSERT INTO questions (id, project_id, position, type, title, description, required, config_json, logic_json, internal_notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      newId("q"),
      newProjectId,
      q.position,
      q.type,
      q.title,
      q.description,
      q.required ? 1 : 0,
      JSON.stringify(q.config),
      q.logic ? JSON.stringify(q.logic) : null,
      q.internalNotes,
      now,
      now,
    ),
  );
  if (statements.length > 0) await c.env.DB.batch(statements);

  await logAudit(c.env, {
    userId: user.id,
    action: "duplicate",
    entityType: "project",
    entityId: newProjectId,
    metadata: { sourceProjectId: project.id },
  });

  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(newProjectId).first();
  return ok(c, mapProject(row as never), 201);
});
