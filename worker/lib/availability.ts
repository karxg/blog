import type { Env } from "../types";
import type { Project, PublicAvailability } from "@shared/types";

export interface AvailabilityCheck {
  available: boolean;
  reason?: Exclude<PublicAvailability, "draft" | "published" | "paused" | "archived">;
  message?: string;
}

const MESSAGES: Record<Exclude<AvailabilityCheck["reason"], undefined>, string> = {
  not_open_yet: "This feedback form isn't open yet.",
  closed_by_schedule: "This feedback form has closed.",
  quota_reached: "This feedback form has reached its response limit.",
};

/**
 * Checks the scheduling window (opensAt/closesAt) and response quota
 * (maxResponses) for an already-published project. Callers decide whether
 * this should block a *new* response — an in-progress response already
 * underway is always allowed to finish (PRD: don't cut off someone mid-fill).
 */
export async function checkScheduleAndQuota(env: Env, project: Project): Promise<AvailabilityCheck> {
  const now = Date.now();
  const { opensAt, closesAt, maxResponses } = project.settings;

  if (opensAt && new Date(opensAt).getTime() > now) {
    return { available: false, reason: "not_open_yet", message: MESSAGES.not_open_yet };
  }
  if (closesAt && new Date(closesAt).getTime() < now) {
    return { available: false, reason: "closed_by_schedule", message: MESSAGES.closed_by_schedule };
  }
  if (maxResponses !== null && maxResponses !== undefined) {
    const countRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM responses WHERE project_id = ?")
      .bind(project.id)
      .first<{ n: number }>();
    if ((countRow?.n ?? 0) >= maxResponses) {
      return { available: false, reason: "quota_reached", message: MESSAGES.quota_reached };
    }
  }

  return { available: true };
}
