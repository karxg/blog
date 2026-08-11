import type { Env } from "../types";
import type { Question } from "@shared/types";
import { mapQuestion } from "./mappers";
import { ApiHttpError } from "./http";

export async function getOwnedQuestionOrThrow(env: Env, questionId: string, userId: string): Promise<Question> {
  const row = await env.DB.prepare(
    `SELECT q.* FROM questions q JOIN projects p ON p.id = q.project_id WHERE q.id = ? AND p.owner_id = ?`,
  )
    .bind(questionId, userId)
    .first();
  if (!row) throw new ApiHttpError(404, "NOT_FOUND", "We couldn't find that question.");
  return mapQuestion(row as never);
}
