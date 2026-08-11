import { getCookie, setCookie } from "hono/cookie";
import type { Context } from "hono";
import type { Env } from "../types";
import { randomToken } from "./ids";

const RESPONDENT_COOKIE = "fbsid";
const RESPONDENT_TTL_SECONDS = 60 * 60 * 24 * 180; // 180 days — long enough to resume, no personal data involved.

/**
 * Anonymous respondent identity. Not tied to a user account — just an
 * unguessable token so someone can resume an in-progress response from the
 * same browser (PRD section 13/14).
 */
export function getOrCreateRespondentSessionId(c: Context): string {
  const env = c.env as Env;
  const existing = getCookie(c, RESPONDENT_COOKIE);
  if (existing) return existing;

  const sessionId = randomToken(24);
  setCookie(c, RESPONDENT_COOKIE, sessionId, {
    httpOnly: true,
    secure: env.ENVIRONMENT === "production",
    sameSite: "Lax",
    path: "/",
    maxAge: RESPONDENT_TTL_SECONDS,
  });
  return sessionId;
}
