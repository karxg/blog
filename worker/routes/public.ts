import { Hono, type Context } from "hono";
import type { Env, AppVariables } from "../types";
import type { PublicProject } from "@shared/types";
import { submitAnswerSchema, startResponseSchema, sanitizeMetadata } from "@shared/validation";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { visibleQuestions } from "@shared/logic";
import { ok, fail, MESSAGES } from "../lib/http";
import { newId, nowIso } from "../lib/ids";
import { mapProject, mapQuestion, mapResponse, mapAnswer } from "../lib/mappers";
import { getOrCreateRespondentSessionId } from "../lib/respondentSession";
import { checkRateLimit } from "../lib/rateLimit";
import { verifyTurnstile } from "../lib/turnstile";
import { checkScheduleAndQuota } from "../lib/availability";

export const publicRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

const MAX_RESPONSES_PER_SESSION = 5;

publicRoutes.get("/projects/:slug", async (c) => {
  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE slug = ?").bind(c.req.param("slug")).first();
  if (!row) return fail(c, 404, "FORM_NOT_FOUND", MESSAGES.FORM_NOT_FOUND);
  const project = mapProject(row as never);

  if (project.status !== "published") {
    return ok(c, { status: project.status, project: null });
  }

  const availability = await checkScheduleAndQuota(c.env, project);
  if (!availability.available) {
    return ok(c, { status: availability.reason, project: null });
  }

  const questionsRes = await c.env.DB.prepare("SELECT * FROM questions WHERE project_id = ? ORDER BY position ASC")
    .bind(project.id)
    .all();
  const questions = (questionsRes.results as Array<Record<string, unknown>>).map((r) => mapQuestion(r as never));

  const publicProject: PublicProject = {
    slug: project.slug,
    publicTitle: project.publicTitle,
    publicDescription: project.publicDescription,
    status: project.status,
    theme: project.theme,
    settings: {
      showProgress: project.settings.showProgress,
      allowBack: project.settings.allowBack,
      autoAdvance: project.settings.autoAdvance,
      showQuestionNumbers: project.settings.showQuestionNumbers,
      estimatedMinutes: project.settings.estimatedMinutes,
      turnstileEnabled: project.settings.turnstileEnabled,
      redirectUrl: project.settings.redirectUrl,
      hidePoweredBy: project.settings.hidePoweredBy,
      completionMessage: project.settings.completionMessage,
      completionSubMessage: project.settings.completionSubMessage,
      allowAnotherResponse: project.settings.allowAnotherResponse,
    },
    questions: questions.map((q) => ({
      id: q.id,
      type: q.type,
      title: q.title,
      description: q.description,
      required: q.required,
      position: q.position,
      config: q.config,
      logic: q.logic,
    })),
  };

  return ok(c, { status: "published", project: publicProject, turnstileSiteKey: c.env.TURNSTILE_SITE_KEY || null });
});

publicRoutes.post("/projects/:slug/start", async (c) => {
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const { allowed } = await checkRateLimit(c.env, `public_start:${ip}`, { limit: 30, windowSeconds: 600 });
  if (!allowed) return fail(c, 429, "RATE_LIMITED", MESSAGES.RATE_LIMITED);

  const row = await c.env.DB.prepare("SELECT * FROM projects WHERE slug = ?").bind(c.req.param("slug")).first();
  if (!row) return fail(c, 404, "FORM_NOT_FOUND", MESSAGES.FORM_NOT_FOUND);
  const project = mapProject(row as never);
  if (project.status !== "published") {
    const messages: Record<string, string> = {
      draft: MESSAGES.FORM_UNAVAILABLE_DRAFT,
      paused: MESSAGES.FORM_UNAVAILABLE_PAUSED,
      archived: MESSAGES.FORM_UNAVAILABLE_ARCHIVED,
    };
    return fail(c, 403, "FORM_UNAVAILABLE", messages[project.status] ?? MESSAGES.FORM_UNAVAILABLE_ARCHIVED);
  }

  const body = await c.req.json().catch(() => ({}));
  const parsed = startResponseSchema.safeParse(body);
  if (!parsed.success || (parsed.data.website && parsed.data.website.length > 0)) {
    // Honeypot tripped or malformed payload — reject quietly without detail.
    return fail(c, 400, "VALIDATION_ERROR", MESSAGES.VALIDATION_ERROR);
  }
  if (project.settings.turnstileEnabled) {
    const validCaptcha = await verifyTurnstile(c.env, parsed.data.turnstileToken, ip);
    if (!validCaptcha) return fail(c, 400, "TURNSTILE_FAILED", "We couldn't verify you're human. Please try again.");
  }

  const sessionId = getOrCreateRespondentSessionId(c);

  // Resume an existing in-progress response for this session + project, if any.
  const existingInProgress = await c.env.DB.prepare(
    "SELECT * FROM responses WHERE project_id = ? AND session_id = ? AND status = 'in_progress' ORDER BY started_at DESC LIMIT 1",
  )
    .bind(project.id, sessionId)
    .first();

  if (existingInProgress) {
    const response = mapResponse(existingInProgress as never);
    const answersRes = await c.env.DB.prepare("SELECT * FROM answers WHERE response_id = ?").bind(response.id).all();
    const answers = (answersRes.results as Array<Record<string, unknown>>).map((r) => mapAnswer(r as never));
    return ok(c, { responseId: response.id, resumed: true, answers: serializeAnswersForClient(answers) });
  }

  if (!project.settings.allowAnotherResponse) {
    const priorCompleted = await c.env.DB.prepare(
      "SELECT id, completed_at FROM responses WHERE project_id = ? AND session_id = ? AND status = 'completed' LIMIT 1",
    )
      .bind(project.id, sessionId)
      .first<{ id: string; completed_at: string }>();
    if (priorCompleted) {
      return ok(c, { responseId: priorCompleted.id, alreadyCompleted: true, answers: {} });
    }
  }

  const countRow = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM responses WHERE project_id = ? AND session_id = ?")
    .bind(project.id, sessionId)
    .first<{ n: number }>();
  if ((countRow?.n ?? 0) >= MAX_RESPONSES_PER_SESSION) {
    return fail(c, 429, "RATE_LIMITED", "You've already submitted feedback here recently.");
  }

  // Only gates a brand-new response — someone already mid-fill (handled above) is always let through to finish.
  const availability = await checkScheduleAndQuota(c.env, project);
  if (!availability.available) {
    return fail(c, 403, "FORM_UNAVAILABLE", availability.message ?? MESSAGES.FORM_UNAVAILABLE_ARCHIVED);
  }

  const id = newId("resp");
  const now = nowIso();
  const metadata = sanitizeMetadata(parsed.data.metadata);
  await c.env.DB.prepare(
    "INSERT INTO responses (id, project_id, session_id, status, started_at, last_activity_at, metadata_json) VALUES (?, ?, ?, 'in_progress', ?, ?, ?)",
  )
    .bind(id, project.id, sessionId, now, now, metadata ? JSON.stringify(metadata) : null)
    .run();

  return ok(c, { responseId: id, resumed: false, answers: {} }, 201);
});

function serializeAnswersForClient(answers: ReturnType<typeof mapAnswer>[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const a of answers) {
    if (!a.questionId) continue; // question was deleted after this answer was recorded
    out[a.questionId] = a.valueJson ?? a.valueText ?? a.valueNumber ?? null;
  }
  return out;
}

async function loadRespondentOwnedResponse(
  c: Context<{ Bindings: Env; Variables: AppVariables }>,
  responseId: string,
) {
  const sessionId = getOrCreateRespondentSessionId(c);
  const row = await c.env.DB.prepare("SELECT * FROM responses WHERE id = ?").bind(responseId).first();
  if (!row) return { error: fail(c, 404, "NOT_FOUND", "We couldn't find that response.") };
  const response = mapResponse(row as never);
  if (response.sessionId !== sessionId) {
    return { error: fail(c, 403, "FORBIDDEN", MESSAGES.FORBIDDEN) };
  }
  return { response };
}

publicRoutes.post("/responses/:responseId/answers", async (c) => {
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const { allowed } = await checkRateLimit(c.env, `public_answer:${ip}`, { limit: 240, windowSeconds: 300 });
  if (!allowed) return fail(c, 429, "RATE_LIMITED", MESSAGES.RATE_LIMITED);

  const { response, error } = await loadRespondentOwnedResponse(c, c.req.param("responseId"));
  if (error) return error;
  if (response!.status === "completed") {
    return fail(c, 409, "ALREADY_SUBMITTED", "This response has already been submitted.");
  }

  const projectRow = await c.env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(response!.projectId).first();
  const project = mapProject(projectRow as never);
  if (project.status === "archived") {
    return fail(c, 403, "FORM_UNAVAILABLE", MESSAGES.FORM_UNAVAILABLE_ARCHIVED);
  }

  const body = await c.req.json().catch(() => null);
  const parsed = submitAnswerSchema.safeParse(body);
  if (!parsed.success || (parsed.data.website && parsed.data.website.length > 0)) {
    return fail(c, 400, "VALIDATION_ERROR", MESSAGES.VALIDATION_ERROR);
  }

  const questionRow = await c.env.DB.prepare("SELECT * FROM questions WHERE id = ? AND project_id = ?")
    .bind(parsed.data.questionId, project.id)
    .first();
  if (!questionRow) return fail(c, 404, "NOT_FOUND", "That question doesn't exist on this form.");
  const question = mapQuestion(questionRow as never);

  const typeDef = getQuestionTypeDef(question.type);
  const validation = typeDef.validate(parsed.data.value, question.config, question.required);
  if (!validation.valid) {
    return fail(c, 400, "VALIDATION_ERROR", validation.message ?? MESSAGES.VALIDATION_ERROR);
  }

  const serialized = typeDef.serialize(parsed.data.value);
  const now = nowIso();
  const snapshot = JSON.stringify({ type: question.type, title: question.title, config: question.config });

  const existing = await c.env.DB.prepare("SELECT id FROM answers WHERE response_id = ? AND question_id = ?")
    .bind(response!.id, question.id)
    .first<{ id: string }>();

  if (existing) {
    await c.env.DB.prepare(
      "UPDATE answers SET value_text = ?, value_number = ?, value_json = ?, question_snapshot_json = ?, updated_at = ? WHERE id = ?",
    )
      .bind(
        serialized.valueText,
        serialized.valueNumber,
        serialized.valueJson !== null ? JSON.stringify(serialized.valueJson) : null,
        snapshot,
        now,
        existing.id,
      )
      .run();
  } else {
    await c.env.DB.prepare(
      `INSERT INTO answers (id, response_id, question_id, question_snapshot_json, value_text, value_number, value_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
      .bind(
        newId("ans"),
        response!.id,
        question.id,
        snapshot,
        serialized.valueText,
        serialized.valueNumber,
        serialized.valueJson !== null ? JSON.stringify(serialized.valueJson) : null,
        now,
        now,
      )
      .run();
  }

  await c.env.DB.prepare("UPDATE responses SET last_activity_at = ? WHERE id = ?").bind(now, response!.id).run();

  return ok(c, { saved: true });
});

publicRoutes.post("/responses/:responseId/complete", async (c) => {
  const { response, error } = await loadRespondentOwnedResponse(c, c.req.param("responseId"));
  if (error) return error;
  if (response!.status === "completed") return ok(c, { completed: true, alreadyCompleted: true });

  const questionsRes = await c.env.DB.prepare("SELECT * FROM questions WHERE project_id = ? ORDER BY position ASC")
    .bind(response!.projectId)
    .all();
  const questions = (questionsRes.results as Array<Record<string, unknown>>).map((r) => mapQuestion(r as never));

  const answersRes = await c.env.DB.prepare("SELECT question_id FROM answers WHERE response_id = ?")
    .bind(response!.id)
    .all<{ question_id: string }>();
  const answeredIds = new Set((answersRes.results ?? []).map((r) => r.question_id));

  // Re-fetch actual answer values for logic evaluation (visibility depends on selected values, not just presence).
  const rawAnswersRes = await c.env.DB.prepare("SELECT question_id, value_text, value_number, value_json FROM answers WHERE response_id = ?")
    .bind(response!.id)
    .all<{ question_id: string; value_text: string | null; value_number: number | null; value_json: string | null }>();
  const valueLookup: Record<string, unknown> = {};
  for (const r of rawAnswersRes.results ?? []) {
    valueLookup[r.question_id] = r.value_json ? JSON.parse(r.value_json) : (r.value_text ?? r.value_number);
  }

  const visible = visibleQuestions(questions, valueLookup);
  const missingRequired = visible.filter((q) => q.required && getQuestionTypeDef(q.type).isAnswerable && !answeredIds.has(q.id));

  if (missingRequired.length > 0) {
    return fail(c, 400, "VALIDATION_ERROR", "Please answer all required questions before submitting.");
  }

  const now = nowIso();
  await c.env.DB.prepare("UPDATE responses SET status = 'completed', completed_at = ?, last_activity_at = ? WHERE id = ?")
    .bind(now, now, response!.id)
    .run();

  return ok(c, { completed: true });
});
