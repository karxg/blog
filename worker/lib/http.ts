import type { Context } from "hono";
import type { ApiError } from "@shared/types";

export class ApiHttpError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function ok<T>(c: Context, data: T, status: 200 | 201 = 200) {
  return c.json({ success: true, data }, status);
}

export function fail(
  c: Context,
  status: number,
  code: string,
  message: string,
) {
  const body: ApiError = { success: false, error: { code, message } };
  return c.json(body, status as never);
}

// Human, non-technical messages for common failure classes (PRD section 50).
export const MESSAGES = {
  VALIDATION_ERROR: "That doesn't look quite right. Please check your answer and try again.",
  UNAUTHENTICATED: "Please sign in to continue.",
  FORBIDDEN: "You don't have permission to do that.",
  NOT_FOUND: "We couldn't find what you were looking for.",
  RATE_LIMITED: "You're going a bit fast. Please wait a moment and try again.",
  SERVER_ERROR: "Something went wrong on our end. Your answer hasn't been lost — please try again.",
  FORM_UNAVAILABLE_DRAFT: "This feedback form isn't available yet.",
  FORM_UNAVAILABLE_PAUSED: "This feedback form is temporarily closed.",
  FORM_UNAVAILABLE_ARCHIVED: "This feedback form is no longer accepting responses.",
  FORM_NOT_FOUND: "This feedback form doesn't exist.",
} as const;
