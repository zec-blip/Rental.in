/**
 * Create a second Supabase Auth account with role = 'demo' for competition judges.
 * Does NOT modify the primary owner ('admin') account.
 *
 * Usage:
 *   node scripts/create-demo-judge.mjs
 *
 * After the competition, deactivate the judge account in Supabase SQL Editor:
 *   update public.profiles set role = 'user' where role = 'demo';
 *   -- or delete the auth user in Supabase Dashboard -> Authentication -> Users
 */
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { createClient } = require("@supabase/supabase-js");

const env = {};
for (const line of fs.readFileSync(".env.local", "utf8").split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, "").trim();
}

if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const sb = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const randHex = crypto.randomBytes(4).toString("hex");
const email = `juri-${randHex}@rentalin-demo.id`;
// 24-character random strong password (letters + digits + safe symbols)
const password = crypto.randomBytes(18).toString("base64url") + "A9!";

const { data, error } = await sb.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { display_name: "Juri Demo" },
});

if (error || !data?.user) {
  console.error("Failed to create demo judge user:", error?.message);
  process.exit(1);
}

const { error: pErr } = await sb
  .from("profiles")
  .upsert({
    id: data.user.id,
    display_name: "Juri Demo",
    role: "demo",
  });

if (pErr) {
  console.error("User created, but failed to assign role='demo' (run migration 0014_demo_role.sql first!):", pErr.message);
  console.error("Created user ID:", data.user.id);
  process.exit(1);
}

console.log("=== DEMO JUDGE ACCOUNT CREATED (DO NOT COMMIT THESE VALUES) ===");
console.log("User ID :", data.user.id);
console.log("Email   :", email);
console.log("Password:", password);
console.log("Role    : demo (no 2FA, masked WA, cannot delete/cancel/export/upload/change settings)");
console.log("");
console.log("To disable after judging, run in Supabase SQL Editor:");
console.log(`  update public.profiles set role = 'user' where id = '${data.user.id}';`);
