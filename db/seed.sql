-- Development seed data (PRD section 92).
-- Creates a local-only admin login and a couple of ready-to-answer projects
-- so the app — and its per-project theming — is immediately testable after
-- `npm run db:migrate:local`.
--
-- Login (LOCAL DEV ONLY — never reuse this password anywhere real):
--   email:    admin@example.com
--   password: DevPassword123!
--
-- Safe to re-run: every insert is idempotent.

INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at)
VALUES (
  'user_seed_admin',
  'admin@example.com',
  'pbkdf2$210000$0102030405060708090a0b0c0d0e0f10$4fa9a7329853b8e477b79a917cb645c64ccb68a4d4ddec977cb4cd73302ca562',
  'Admin',
  'admin',
  '2026-01-01T00:00:00.000Z',
  '2026-01-01T00:00:00.000Z'
)
ON CONFLICT(email) DO NOTHING;

INSERT INTO projects (
  id, owner_id, name, description, public_title, public_description, slug, status,
  theme_config, settings_json, created_at, updated_at, published_at
)
VALUES (
  'proj_seed_workshop',
  'user_seed_admin',
  'Workshop Feedback',
  'Seed project for local development.',
  'Workshop Feedback',
  'Tell us what you really think — it only takes a couple of minutes.',
  'workshop-feedback',
  'published',
  '{"preset":"editorial","accentColor":"#1f3a5f","backgroundColor":"#f7f6f2","textColor":"#1a1a18","cardColor":"#ffffff","buttonStyle":"solid","fontPairing":"fraunces","radius":"soft","cardStyle":"elevated","progressStyle":"bar"}',
  '{"estimatedMinutes":2}',
  '2026-01-01T00:00:00.000Z',
  '2026-01-01T00:00:00.000Z',
  '2026-01-01T00:00:00.000Z'
)
ON CONFLICT(id) DO NOTHING;

INSERT INTO questions (id, project_id, position, type, title, description, required, config_json, logic_json, internal_notes, created_at, updated_at)
VALUES
  (
    'q_seed_1', 'proj_seed_workshop', 0, 'rating',
    'How useful was the workshop?', NULL, 1,
    '{"scale":10,"style":"numbers"}', NULL, NULL,
    '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'
  ),
  (
    'q_seed_2', 'proj_seed_workshop', 1, 'multiple_choice',
    'What was the most useful part?', NULL, 1,
    '{"options":[{"id":"opt_content","label":"Content"},{"id":"opt_speaker","label":"Speaker"},{"id":"opt_exercises","label":"Exercises"},{"id":"opt_networking","label":"Networking"},{"id":"opt_other","label":"Other"}],"allowMultiple":false}',
    NULL, NULL,
    '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'
  ),
  (
    'q_seed_3', 'proj_seed_workshop', 2, 'yes_no',
    'Would you recommend it to a colleague?', NULL, 1,
    '{}', NULL, NULL,
    '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'
  ),
  (
    'q_seed_4', 'proj_seed_workshop', 3, 'nps',
    'How likely are you to attend another session?', 'On a scale of 0-10.', 1,
    '{}', NULL, NULL,
    '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'
  ),
  (
    'q_seed_5', 'proj_seed_workshop', 4, 'long_text',
    'What should we improve?', 'Be as specific as you like.', 0,
    '{"maxLength":2000}', NULL, NULL,
    '2026-01-01T00:00:00.000Z', '2026-01-01T00:00:00.000Z'
  )
ON CONFLICT(id) DO NOTHING;

-- A second seed project with a completely different preset, so switching
-- between the two immediately shows off per-project personalization.
INSERT INTO projects (
  id, owner_id, name, description, public_title, public_description, slug, status,
  theme_config, settings_json, created_at, updated_at, published_at
)
VALUES (
  'proj_seed_playful',
  'user_seed_admin',
  'Product Beta Feedback',
  'Seed project for local development.',
  'How''s the beta going?',
  'Two minutes, straight talk — no wrong answers.',
  'product-beta-feedback',
  'published',
  '{"preset":"playful","accentColor":"#c2185b","backgroundColor":"#fff8f5","textColor":"#2b211b","cardColor":"#ffffff","buttonStyle":"soft","fontPairing":"instrument-serif","radius":"round","cardStyle":"elevated","progressStyle":"count"}',
  '{"estimatedMinutes":1}',
  '2026-01-02T00:00:00.000Z',
  '2026-01-02T00:00:00.000Z',
  '2026-01-02T00:00:00.000Z'
)
ON CONFLICT(id) DO NOTHING;

INSERT INTO questions (id, project_id, position, type, title, description, required, config_json, logic_json, internal_notes, created_at, updated_at)
VALUES
  (
    'q_beta_1', 'proj_seed_playful', 0, 'yes_no',
    'Would you recommend the beta to a friend?', NULL, 1,
    '{}', NULL, NULL,
    '2026-01-02T00:00:00.000Z', '2026-01-02T00:00:00.000Z'
  ),
  (
    'q_beta_2', 'proj_seed_playful', 1, 'short_text',
    'What''s the one thing we should fix first?', NULL, 0,
    '{"maxLength":300}', NULL, NULL,
    '2026-01-02T00:00:00.000Z', '2026-01-02T00:00:00.000Z'
  )
ON CONFLICT(id) DO NOTHING;
