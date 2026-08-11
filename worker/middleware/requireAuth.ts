import type { MiddlewareHandler } from "hono";
import type { Env, AppVariables } from "../types";
import { getSessionUser, checkCsrf } from "../lib/auth";
import { fail, MESSAGES } from "../lib/http";

export const requireAuth: MiddlewareHandler<{ Bindings: Env; Variables: AppVariables }> = async (c, next) => {
  const session = await getSessionUser(c, c.env);
  if (!session) {
    return fail(c, 401, "UNAUTHENTICATED", MESSAGES.UNAUTHENTICATED);
  }
  if (!checkCsrf(c)) {
    return fail(c, 403, "CSRF_INVALID", "Your session expired. Please refresh and try again.");
  }
  c.set("user", session.user);
  c.set("sessionId", session.sessionId);
  await next();
};
