/**
 * Reset & re-seed safe FICTIONAL sample data for judge testing.
 * Contains ZERO real customer names or real WhatsApp numbers.
 * Does NOT modify profiles (owner/demo accounts), stations, games, or venue_settings.
 *
 * Usage:
 *   node scripts/reset-demo-data.mjs
 */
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

// 1. Clear transactional tables
for (const [table, col] of [
  ["qr_tokens", "token_hash"],
  ["staff_requests", "id"],
  ["sessions", "id"],
  ["bookings", "id"],
]) {
  await sb.from(table).delete().not(col, "is", null);
}

// 2. Grab existing stations + a profile id for FK
const { data: stations } = await sb.from("stations").select("id, name, type").order("name");
const { data: profiles } = await sb.from("profiles").select("id").limit(1);
if (!stations?.length || !profiles?.length) {
  console.error("Need at least 1 station and 1 profile to seed demo data.");
  process.exit(1);
}

const userId = profiles[0].id;
const vip = stations.find((s) => s.type === "vip") ?? stations[0];
const ps4a = stations.find((s) => s.type === "reguler") ?? stations[0];
const board = stations.find((s) => s.type === "board") ?? stations[0];

const now = Date.now();
const iso = (offsetMin) => new Date(now + offsetMin * 60000).toISOString();
const range = (startMin, endMin) => `[${iso(startMin)},${iso(endMin)})`;

const sampleBookings = [
  {
    code: "DM1001A",
    station_id: vip.id,
    user_id: userId,
    customer_name: "Bima Contoh",
    customer_phone: "080000000001",
    during: range(-30, 90),
    status: "checked_in",
    payment_status: "paid",
    payment_method: "qris",
    amount_idr: 40000,
    party_size: 2,
  },
  {
    code: "DM1002B",
    station_id: ps4a.id,
    user_id: userId,
    customer_name: "Sinta Contoh",
    customer_phone: "080000000002",
    during: range(15, 135),
    status: "confirmed",
    payment_status: "paid",
    payment_method: "gopay",
    amount_idr: 16000,
    party_size: 2,
  },
  {
    code: "DM1003C",
    station_id: board.id,
    user_id: userId,
    customer_name: "Raka Contoh",
    customer_phone: "080000000003",
    during: range(60, 180),
    status: "pending",
    payment_status: "unpaid",
    payment_method: "cash",
    amount_idr: 30000,
    party_size: 4,
  },
];

const { data: inserted, error: bErr } = await sb.from("bookings").insert(sampleBookings).select("id, code, station_id");
if (bErr) {
  console.error("Failed to seed bookings:", bErr.message);
  process.exit(1);
}

console.log(`Seeded ${inserted?.length ?? 0} fictional sample bookings (DM1001A, DM1002B, DM1003C).`);
console.log("Zero real names or real WhatsApp numbers used.");
