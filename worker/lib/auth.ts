import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Context } from "hono";
import type { Env, AuthedUser } from "../types";
import { newId } from "./ids";

export const SESSION_COOKIE = "session";
export const CSRF_COOKIE = "csrf_token";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

function isSecureRequest(c: Context): boolean {
  const env = c.env as Env;
  return env.ENVIRONMENT === "production";
}

export async function createSession(c: Context, env: Env, userId: string): Promise<string> {
  const sessionId = newId("sess");
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  await env.DB.prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")
    .bind(sessionId, userId, expiresAt)
    .run();

  setCookie(c, SESSION_COOKIE, sessionId, {
    httpOnly: true,
    secure: isSecureRequest(c),
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  const csrfToken = newId("csrf");
  setCookie(c, CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    secure: isSecureRequest(c),
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return sessionId;
}

export async function destroySession(c: Context, env: Env): Promise<void> {
  const sessionId = getCookie(c, SESSION_COOKIE);
  if (sessionId) {
    await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(sessionId).run();
  }
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  deleteCookie(c, CSRF_COOKIE, { path: "/" });
}

export async function getSessionUser(c: Context, env: Env): Promise<{ user: AuthedUser; sessionId: string } | null> {
  const sessionId = getCookie(c, SESSION_COOKIE);
  if (!sessionId) return null;

  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.role, s.expires_at
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ?`,
  )
    .bind(sessionId)
    .first<{ id: string; email: string; name: string; role: string; expires_at: string }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE id = ?").bind(sessionId).run();
    return null;
  }

  return {
    user: { id: row.id, email: row.email, name: row.name, role: "admin" },
    sessionId,
  };
}

/** Double-submit CSRF check for cookie-authenticated mutating requests. */
export function checkCsrf(c: Context): boolean {
  const method = c.req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;
  const cookieToken = getCookie(c, CSRF_COOKIE);
  const headerToken = c.req.header("x-csrf-token");
  return Boolean(cookieToken) && cookieToken === headerToken;
}
