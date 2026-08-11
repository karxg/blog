import type { Env } from "../types";

/**
 * Lightweight fixed-window rate limiter backed by D1. Good enough for a
 * single-worker, free-tier-friendly deployment — avoids needing a Durable
 * Object or external store just to throttle requests.
 */
export async function checkRateLimit(
  env: Env,
  bucketKey: string,
  opts: { limit: number; windowSeconds: number },
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const windowMs = opts.windowSeconds * 1000;

  const existing = await env.DB.prepare(
    "SELECT window_started_at, count FROM rate_limits WHERE bucket_key = ?",
  )
    .bind(bucketKey)
    .first<{ window_started_at: string; count: number }>();

  if (!existing) {
    await env.DB.prepare(
      "INSERT INTO rate_limits (bucket_key, window_started_at, count) VALUES (?, ?, 1) " +
        "ON CONFLICT(bucket_key) DO UPDATE SET window_started_at = excluded.window_started_at, count = 1",
    )
      .bind(bucketKey, new Date(now).toISOString())
      .run();
    return { allowed: true, remaining: opts.limit - 1 };
  }

  const windowStart = new Date(existing.window_started_at).getTime();
  if (now - windowStart > windowMs) {
    await env.DB.prepare(
      "UPDATE rate_limits SET window_started_at = ?, count = 1 WHERE bucket_key = ?",
    )
      .bind(new Date(now).toISOString(), bucketKey)
      .run();
    return { allowed: true, remaining: opts.limit - 1 };
  }

  if (existing.count >= opts.limit) {
    return { allowed: false, remaining: 0 };
  }

  await env.DB.prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket_key = ?")
    .bind(bucketKey)
    .run();
  return { allowed: true, remaining: opts.limit - existing.count - 1 };
}
