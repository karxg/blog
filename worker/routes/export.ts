import { Hono } from "hono";
import type { Env, AppVariables } from "../types";
import { mapAnswer, mapQuestion, mapResponse } from "../lib/mappers";
import { getQuestionTypeDef } from "@shared/questionTypes";
import { getOwnedProjectOrThrow } from "../lib/projectAccess";
import { requireAuth } from "../middleware/requireAuth";
import { toCsv } from "../lib/csv";

export const exportRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();
// Scoped (not "*") — mounted at bare "/api"; "*" would expand to "/api/*" and
// shadow the unauthenticated /api/public/* routes too.
exportRoutes.use("/projects/*", requireAuth);

exportRoutes.get("/projects/:projectId/export.csv", async (c) => {
  const user = c.get("user")!;
  const project = await getOwnedProjectOrThrow(c.env, c.req.param("projectId"), user.id);

  const questionsRes = await c.env.DB.prepare("SELECT * FROM questions WHERE project_id = ? ORDER BY position ASC")
    .bind(project.id)
    .all();
  const questions = (questionsRes.results as Array<Record<string, unknown>>).map((r) => mapQuestion(r as never));

  const responsesRes = await c.env.DB.prepare("SELECT * FROM responses WHERE project_id = ? ORDER BY started_at ASC")
    .bind(project.id)
    .all();
  const responses = (responsesRes.results as Array<Record<string, unknown>>).map((r) => mapResponse(r as never));

  const answersRes = await c.env.DB.prepare(
    `SELECT a.* FROM answers a JOIN responses r ON r.id = a.response_id WHERE r.project_id = ?`,
  )
    .bind(project.id)
    .all();
  const allAnswers = (answersRes.results as Array<Record<string, unknown>>).map((r) => mapAnswer(r as never));
  const answersByResponse = new Map<string, typeof allAnswers>();
  for (const a of allAnswers) {
    const list = answersByResponse.get(a.responseId) ?? [];
    list.push(a);
    answersByResponse.set(a.responseId, list);
  }

  const headers = ["response_id", "status", "started_at", "submitted_at", "completion_time_seconds", ...questions.map((q) => q.title)];

  const rows = responses.map((r) => {
    const answers = answersByResponse.get(r.id) ?? [];
    const answerByQ = new Map(answers.filter((a) => a.questionId).map((a) => [a.questionId as string, a]));
    const completionSeconds =
      r.completedAt && r.startedAt ? Math.round((new Date(r.completedAt).getTime() - new Date(r.startedAt).getTime()) / 1000) : "";

    const questionCells = questions.map((q) => {
      const answer = answerByQ.get(q.id);
      if (!answer) return "";
      const def = getQuestionTypeDef(q.type);
      return def.display({ valueText: answer.valueText, valueNumber: answer.valueNumber, valueJson: answer.valueJson }, q.config);
    });

    return [r.id, r.status, r.startedAt, r.completedAt ?? "", String(completionSeconds), ...questionCells];
  });

  const csv = toCsv(headers, rows);
  const filename = `${project.slug}-responses.csv`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
