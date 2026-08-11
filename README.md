# Feedback

A Typeform-like, UX-first feedback platform. One question at a time, fast,
mobile-first, built to run entirely on Cloudflare's free tier (Workers + D1).

## Stack

- **Frontend**: React + TypeScript + Vite, Tailwind CSS
- **Backend**: Cloudflare Worker (Hono)
- **Database**: Cloudflare D1
- **Auth**: PBKDF2-hashed password + HttpOnly session cookie + CSRF, single admin
- **Validation**: Zod
- **Bot protection**: Cloudflare Turnstile (optional, no-ops if unconfigured)

Project structure:

```
shared/     Framework-agnostic domain logic used by BOTH the Worker and the
            frontend: types, question-type registry (validate/serialize/
            display), conditional logic, stats (NPS/rating/choice), zod schemas.
worker/     Cloudflare Worker API (Hono). routes/, lib/, middleware/.
src/        React app. components/{feedback,builder,admin,ui}, pages/, hooks/, lib/.
migrations/ D1 schema migrations.
db/         Local dev seed data.
scripts/    Admin bootstrap script (no hard-coded credentials).
tests/      Vitest unit tests for shared/worker business logic.
```

## Local development

```bash
npm install

# 1. Create local D1 tables
npm run db:migrate:local

# 2. Seed dev data — a login + two example projects with different themes
npm run db:seed:local
#   email:    admin@example.com
#   password: DevPassword123!   (LOCAL ONLY — never reuse)

# 3. Run the Worker API
npm run dev:worker      # http://127.0.0.1:8787

# 4. In another terminal, run the frontend (proxies /api to the Worker)
npm run dev              # http://localhost:5173
```

Visit `http://localhost:5173/login`, sign in, and you'll land on the
dashboard with two seeded projects. Public forms live at `/f/<slug>`, e.g.
`http://localhost:5173/f/workshop-feedback`.

### Creating your own admin login

Never hard-code a password. Instead:

```bash
node scripts/create-admin.mjs --email you@example.com --local
node scripts/create-admin.mjs --email you@example.com --remote   # production
```

You'll be prompted for a password (hidden input); it's PBKDF2-hashed locally
before ever touching the database.

### Resetting local data

```bash
npm run db:reset:local
```

## Testing, linting, type-checking

```bash
npm run test        # vitest — shared question-type/logic/stats + worker unit tests
npm run typecheck    # tsc -b across app + worker + shared
npm run lint          # eslint
npm run build         # full production build (frontend + typecheck)
```

## Deploying to Cloudflare

```bash
npx wrangler d1 create feedback-db
# paste the printed database_id into wrangler.toml

npm run db:migrate:remote
node scripts/create-admin.mjs --email you@example.com --remote

npx wrangler secret put SESSION_SECRET
# optional bot protection:
npx wrangler secret put TURNSTILE_SECRET_KEY
# set TURNSTILE_SITE_KEY in wrangler.toml [vars] (not secret)

npm run deploy
```

## Environment variables

See `.env.example`. Secrets are set with `wrangler secret put <NAME>` and are
never committed. `TURNSTILE_SITE_KEY` is not secret and lives in
`wrangler.toml [vars]`.

## Personalization

Every project has its own `ThemeConfig` (accent/background/card color, font
pairing, corner radius, card style, button style, progress style) — six
presets (Minimal, Warm, Dark, Editorial, Playful, Mono) ship as full look
combinations, not just recolors, and every field is independently
overridable per project in **Project settings → Appearance**. The
respondent experience reads these as CSS custom properties
(`--accent`, `--font-heading`, `--card-radius`, …), so no component
hard-codes a look.

## Known follow-ups (not done in V1, by design)

- Playwright end-to-end tests (unit tests cover the business logic; e2e
  would add browser-level coverage of the full respondent journey).
- File upload / image-choice / matrix / ranking question types (PRD
  explicitly defers these).
- Multi-user workspaces, billing, OAuth (architecture allows them; not built).
