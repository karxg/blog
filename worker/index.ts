import { Hono } from "hono";
import type { Env, AppVariables } from "./types";
import { errorHandler } from "./middleware/errorHandler";
import { authRoutes } from "./routes/auth";
import { projectRoutes } from "./routes/projects";
import { questionRoutes } from "./routes/questions";
import { responseRoutes } from "./routes/responses";
import { analyticsRoutes } from "./routes/analytics";
import { exportRoutes } from "./routes/export";
import { publicRoutes } from "./routes/public";
import { auditRoutes } from "./routes/audit";

const app = new Hono<{ Bindings: Env; Variables: AppVariables }>();

app.onError(errorHandler);

// Defensive request-size guard — protects D1/CPU from oversized bodies (PRD section 42).
app.use("/api/*", async (c, next) => {
  const contentLength = Number(c.req.header("content-length") ?? 0);
  if (contentLength > 256 * 1024) {
    return c.json({ success: false, error: { code: "PAYLOAD_TOO_LARGE", message: "That request is too large." } }, 413);
  }
  await next();
});

app.get("/api/health", (c) => c.json({ success: true, data: { ok: true } }));

app.route("/api/auth", authRoutes);
app.route("/api/projects", projectRoutes);
app.route("/api", questionRoutes); // exposes /api/projects/:id/questions* and /api/questions/:id*
app.route("/api", responseRoutes); // exposes /api/projects/:id/responses and /api/responses/:id
app.route("/api", analyticsRoutes); // exposes /api/projects/:id/analytics and /api/analytics/overview
app.route("/api", exportRoutes); // exposes /api/projects/:id/export.csv
app.route("/api", auditRoutes); // exposes /api/audit-logs
app.route("/api/public", publicRoutes);

app.notFound((c) => {
  if (c.req.path.startsWith("/api/")) {
    return c.json({ success: false, error: { code: "NOT_FOUND", message: "Not found." } }, 404);
  }
  return c.env.ASSETS.fetch(c.req.raw);
});

export default app;
