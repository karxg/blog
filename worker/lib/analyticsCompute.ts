import type { Env } from "../types";
import type { Question } from "@shared/types";
import { calculateNps, calculateRatingStats, calculateChoiceStats, type DropoffPoint } from "@shared/stats";
import type { ProjectAnalytics, QuestionAnalytics } from "@shared/analytics";
import { mapQuestion } from "./mappers";

export type { ProjectAnalytics, QuestionAnalytics } from "@shared/analytics";

export async function computeProjectAnalytics(env: Env, projectId: string): Promise<ProjectAnalytics> {
  const summary = await env.DB.prepare(
    `SELECT
       COUNT(*) AS total,
       SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
       AVG(CASE WHEN status = 'completed' THEN (julianday(completed_at) - julianday(started_at)) * 86400 END) AS avg_seconds
     FROM responses WHERE project_id = ?`,
  )
    .bind(projectId)
    .first<{ total: number; completed: number; avg_seconds: number | null }>();

  const totalResponses = summary?.total ?? 0;
  const completedResponses = summary?.completed ?? 0;

  const timeSeriesRes = await env.DB.prepare(
    `SELECT date(started_at) AS d, COUNT(*) AS n FROM responses WHERE project_id = ?
     GROUP BY date(started_at) ORDER BY d ASC LIMIT 90`,
  )
    .bind(projectId)
    .all<{ d: string; n: number }>();

  const questionsRes = await env.DB.prepare("SELECT * FROM questions WHERE project_id = ? ORDER BY position ASC")
    .bind(projectId)
    .all();
  const questions = (questionsRes.results as Array<Record<string, unknown>>).map((r) => mapQuestion(r as never));

  const dropoff: DropoffPoint[] = [];
  const questionAnalytics: QuestionAnalytics[] = [];

  for (const q of questions) {
    const reachedRow = await env.DB.prepare(
      `SELECT COUNT(DISTINCT r.id) AS n FROM responses r
       WHERE r.project_id = ? AND (
         r.status = 'completed' OR
         EXISTS (SELECT 1 FROM answers a JOIN questions q2 ON q2.id = a.question_id WHERE a.response_id = r.id AND q2.position >= ?)
       )`,
    )
      .bind(projectId, q.position)
      .first<{ n: number }>();
    const reached = reachedRow?.n ?? 0;

    const answersRes = await env.DB.prepare("SELECT value_text, value_number, value_json FROM answers WHERE question_id = ?")
      .bind(q.id)
      .all<{ value_text: string | null; value_number: number | null; value_json: string | null }>();
    const rows = answersRes.results ?? [];
    const answeredRows = rows.filter((r) => r.value_text !== null || r.value_number !== null || r.value_json !== null);
    const answered = answeredRows.length;

    dropoff.push({ questionId: q.id, position: q.position, reached, answered, dropoff: Math.max(0, reached - answered) });

    questionAnalytics.push(buildQuestionAnalytics(q, answeredRows, reached - answered));
  }

  return {
    totalResponses,
    completedResponses,
    partialResponses: totalResponses - completedResponses,
    completionRate: totalResponses === 0 ? 0 : Math.round((completedResponses / totalResponses) * 100),
    averageCompletionSeconds: summary?.avg_seconds ?? null,
    responsesOverTime: (timeSeriesRes.results ?? []).map((r) => ({ date: r.d, count: r.n })),
    dropoff,
    questions: questionAnalytics,
  };
}

function buildQuestionAnalytics(
  q: Question,
  answeredRows: Array<{ value_text: string | null; value_number: number | null; value_json: string | null }>,
  skipped: number,
): QuestionAnalytics {
  const answered = answeredRows.length;
  switch (q.type) {
    case "rating": {
      const scale = Number((q.config as { scale?: number }).scale ?? 5);
      const values = answeredRows.map((r) => r.value_number).filter((v): v is number => v !== null);
      return { questionId: q.id, type: "rating", title: q.title, answered, skipped, stats: calculateRatingStats(values, scale) };
    }
    case "nps": {
      const values = answeredRows.map((r) => r.value_number).filter((v): v is number => v !== null);
      return { questionId: q.id, type: "nps", title: q.title, answered, skipped, stats: calculateNps(values) };
    }
    case "multiple_choice": {
      const options = ((q.config as { options?: { id: string; label: string }[] }).options ?? []);
      const selections = answeredRows.map((r) => {
        if (r.value_json) {
          try {
            const parsed = JSON.parse(r.value_json);
            return Array.isArray(parsed) ? parsed.map(String) : [];
          } catch {
            return [];
          }
        }
        return r.value_text ? [r.value_text] : [];
      });
      return { questionId: q.id, type: "multiple_choice", title: q.title, answered, skipped, stats: calculateChoiceStats(selections, options) };
    }
    case "yes_no": {
      const yes = answeredRows.filter((r) => r.value_text === "yes").length;
      const no = answeredRows.filter((r) => r.value_text === "no").length;
      return { questionId: q.id, type: "yes_no", title: q.title, answered, skipped, stats: { yes, no } };
    }
    case "statement":
      return { questionId: q.id, type: "statement", title: q.title, answered, skipped };
    default: {
      const responses = answeredRows
        .map((r) => r.value_text ?? (r.value_number !== null ? String(r.value_number) : ""))
        .filter(Boolean)
        .slice(0, 200);
      return { questionId: q.id, type: q.type as never, title: q.title, answered, skipped, responses };
    }
  }
}
