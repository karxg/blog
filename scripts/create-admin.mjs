#!/usr/bin/env node
/**
 * Creates (or updates) the single admin user without ever hard-coding a
 * password anywhere in the app. Hashing happens locally with the exact same
 * PBKDF2 scheme the Worker uses to verify logins (see worker/lib/password.ts) —
 * the plaintext password never touches the database or the repo.
 *
 * Usage:
 *   node scripts/create-admin.mjs --email you@example.com --name "Your Name" [--local | --remote]
 * You'll be prompted for a password (input is hidden). The script writes a
 * one-off SQL file and, if --local/--remote is passed, applies it immediately
 * via wrangler; otherwise it prints the wrangler command to run yourself.
 */
import { randomUUID, randomBytes, webcrypto } from "node:crypto";
import { writeFileSync, unlinkSync } from "node:fs";
import { execSync } from "node:child_process";
import readline from "node:readline";

const ITERATIONS = 210_000;

function parseArgs() {
  const args = process.argv.slice(2);
  const out = { email: null, name: "Admin", mode: null };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--email") out.email = args[++i];
    else if (args[i] === "--name") out.name = args[++i];
    else if (args[i] === "--local") out.mode = "local";
    else if (args[i] === "--remote") out.mode = "remote";
  }
  return out;
}

function readHiddenPassword(prompt) {
  return new Promise((resolve) => {
    process.stdout.write(prompt);
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    // Mute echo so the password isn't printed to the terminal.
    // eslint-disable-next-line no-underscore-dangle
    rl._writeToOutput = () => {};
    rl.question("", (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function toHex(buf) {
  return Buffer.from(buf).toString("hex");
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const keyMaterial = await webcrypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const derived = await webcrypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(derived)}`;
}

async function main() {
  const { email, name, mode } = parseArgs();
  if (!email) {
    console.error("Usage: node scripts/create-admin.mjs --email you@example.com [--name \"Your Name\"] [--local | --remote]");
    process.exit(1);
  }

  const password = await readHiddenPassword("Choose an admin password (min 10 chars): ");
  if (password.length < 10) {
    console.error("Password must be at least 10 characters.");
    process.exit(1);
  }
  const confirm = await readHiddenPassword("Confirm password: ");
  if (confirm !== password) {
    console.error("Passwords didn't match.");
    process.exit(1);
  }

  const hash = await hashPassword(password);
  const id = `user_${randomUUID().replace(/-/g, "")}`;
  const now = new Date().toISOString();
  const escapedEmail = email.toLowerCase().replace(/'/g, "''");
  const escapedName = name.replace(/'/g, "''");

  const sql = `INSERT INTO users (id, email, password_hash, name, role, created_at, updated_at)
VALUES ('${id}', '${escapedEmail}', '${hash}', '${escapedName}', 'admin', '${now}', '${now}')
ON CONFLICT(email) DO UPDATE SET password_hash = excluded.password_hash, name = excluded.name, updated_at = excluded.updated_at;
`;

  const tmpFile = `.tmp-create-admin-${Date.now()}.sql`;
  writeFileSync(tmpFile, sql, "utf8");

  try {
    if (mode) {
      console.log(`Applying via wrangler d1 execute (--${mode})...`);
      execSync(`npx wrangler d1 execute feedback-db --${mode} --file=${tmpFile}`, { stdio: "inherit" });
      console.log(`\nAdmin user ready: ${escapedEmail}`);
    } else {
      console.log(`\nWrote ${tmpFile}. Apply it with one of:\n`);
      console.log(`  npx wrangler d1 execute feedback-db --local --file=${tmpFile}`);
      console.log(`  npx wrangler d1 execute feedback-db --remote --file=${tmpFile}\n`);
      console.log("(Re-run this script with --local or --remote to do it automatically.)");
      return; // leave the file for the user to apply manually
    }
  } finally {
    if (mode) unlinkSync(tmpFile);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
