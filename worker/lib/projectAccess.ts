import type { Env } from "../types";
import type { Project } from "@shared/types";
import { mapProject } from "./mappers";
import { ApiHttpError } from "./http";

/**
 * Fetches a project and verifies the requesting user owns it. Returns 404
 * (not 403) when the project belongs to someone else, so we never confirm
 * or deny existence to a non-owner (PRD section 40/42: always validate
 * ownership server-side; never trust client-supplied IDs).
 */
export async function getOwnedProjectOrThrow(env: Env, projectId: string, userId: string): Promise<Project> {
  const row = await env.DB.prepare("SELECT * FROM projects WHERE id = ?").bind(projectId).first();
  if (!row) throw new ApiHttpError(404, "NOT_FOUND", "We couldn't find that project.");
  const project = mapProject(row as never);
  if (project.ownerId !== userId) throw new ApiHttpError(404, "NOT_FOUND", "We couldn't find that project.");
  return project;
}
