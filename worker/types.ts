export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  ENVIRONMENT: string;
  TURNSTILE_SITE_KEY: string;
  TURNSTILE_SECRET_KEY?: string;
  SESSION_SECRET: string;
  ADMIN_EMAIL?: string;
  ADMIN_PASSWORD?: string;
}

export interface AuthedUser {
  id: string;
  email: string;
  name: string;
  role: "admin";
}

export interface AppVariables {
  user: AuthedUser | null;
  sessionId: string | null;
}
