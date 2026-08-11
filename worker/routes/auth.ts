import { Hono } from "hono";
import { loginSchema } from "@shared/validation";
import type { Env, AppVariables } from "../types";
import { ok, fail, MESSAGES } from "../lib/http";
import { verifyPassword } from "../lib/password";
import { createSession, destroySession, getSessionUser } from "../lib/auth";
import { checkRateLimit } from "../lib/rateLimit";
import { requireAuth } from "../middleware/requireAuth";
import { logAudit } from "../lib/audit";

export const authRoutes = new Hono<{ Bindings: Env; Variables: AppVariables }>();

authRoutes.post("/login", async (c) => {
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const { allowed } = await checkRateLimit(c.env, `login:${ip}`, { limit: 10, windowSeconds: 60 * 5 });
  if (!allowed) return fail(c, 429, "RATE_LIMITED", MESSAGES.RATE_LIMITED);

  const body = await c.req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return fail(c, 400, "VALIDATION_ERROR", "Enter a valid email and password.");

  const user = await c.env.DB.prepare("SELECT id, email, name, password_hash, role FROM users WHERE email = ?")
    .bind(parsed.data.email.toLowerCase())
    .first<{ id: string; email: string; name: string; password_hash: string; role: string }>();

  // Constant-shape response whether the user exists or not, to avoid leaking which emails are registered.
  const validPassword = user ? await verifyPassword(parsed.data.password, user.password_hash) : false;
  if (!user || !validPassword) {
    await logAudit(c.env, { userId: null, action: "login_failed", entityType: "user", entityId: parsed.data.email.toLowerCase() });
    return fail(c, 401, "INVALID_CREDENTIALS", "Incorrect email or password.");
  }

  await createSession(c, c.env, user.id);
  await logAudit(c.env, { userId: user.id, action: "login", entityType: "user", entityId: user.id });

  return ok(c, { id: user.id, email: user.email, name: user.name, role: user.role });
});

authRoutes.post("/logout", requireAuth, async (c) => {
  const user = c.get("user")!;
  await destroySession(c, c.env);
  await logAudit(c.env, { userId: user.id, action: "logout", entityType: "user", entityId: user.id });
  return ok(c, { loggedOut: true });
});

authRoutes.get("/me", async (c) => {
  const session = await getSessionUser(c, c.env);
  if (!session) return fail(c, 401, "UNAUTHENTICATED", MESSAGES.UNAUTHENTICATED);
  return ok(c, session.user);
});
