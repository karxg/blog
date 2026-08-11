/** Mirrors the allowlist in shared/validation.ts METADATA_KEY_PATTERN — utm_* and hidden_* query params only. */
const METADATA_KEY_PATTERN = /^(utm_[a-z_]+|hidden_[a-zA-Z0-9_]+)$/;

export function captureUrlMetadata(search: string): Record<string, string> | undefined {
  const params = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const [key, value] of params.entries()) {
    if (METADATA_KEY_PATTERN.test(key) && value) out[key] = value.slice(0, 500);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}
