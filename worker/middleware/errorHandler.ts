import type { ErrorHandler } from "hono";
import { ZodError } from "zod";
import { ApiHttpError, fail, MESSAGES } from "../lib/http";

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof ApiHttpError) {
    return fail(c, err.status, err.code, err.message);
  }
  if (err instanceof ZodError) {
    const first = err.issues[0];
    return fail(c, 400, "VALIDATION_ERROR", first?.message ?? MESSAGES.VALIDATION_ERROR);
  }
  // Never leak stack traces or internal error details to the client (PRD section 76/77).
  console.error("Unhandled API error:", err);
  return fail(c, 500, "SERVER_ERROR", MESSAGES.SERVER_ERROR);
};
