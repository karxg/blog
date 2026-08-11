import type { Env } from "../types";

/**
 * Verifies a Cloudflare Turnstile token server-side. No-ops (returns true)
 * when Turnstile isn't configured, so the app works out of the box on a
 * fresh Cloudflare account before secrets are set up.
 */
export async function verifyTurnstile(env: Env, token: string | undefined, remoteIp: string | undefined): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;

  const body = new URLSearchParams();
  body.set("secret", env.TURNSTILE_SECRET_KEY);
  body.set("response", token);
  if (remoteIp) body.set("remoteip", remoteIp);

  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    const json = (await res.json()) as { success: boolean };
    return json.success === true;
  } catch {
    // Fail open on Turnstile outage rather than blocking every respondent;
    // rate limiting + honeypot remain as backstops.
    return true;
  }
}
