import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

if (typeof window !== "undefined") {
  throw new Error("admin/auth.ts must only be imported on the server.");
}

export type AdminRole = "admin" | "demo";

export interface AdminSession {
  userId: string;
  email: string;
  role: AdminRole;
  displayName: string;
}

const SESSION_COOKIE = "rentalin_admin_exp";
const MAX_SESSION_MS = 8 * 60 * 60 * 1000; // 8 hours

function isAllowedAdminRole(raw?: string | null): raw is AdminRole {
  return raw === "admin" || raw === "demo";
}

export function maskPhoneNumber(raw?: string | null): string {
  const s = String(raw ?? "").trim();
  if (!s) return "—";
  const digits = s.replace(/\s+/g, "");
  if (digits.length <= 6) return "****";
  return `${digits.slice(0, 4)}****${digits.slice(-3)}`;
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const expRaw = cookieStore.get(SESSION_COOKIE)?.value;
  if (expRaw) {
    const exp = Number(expRaw);
    if (!Number.isFinite(exp) || Date.now() > exp) {
      return null;
    }
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const admin = getSupabaseAdminClient();
  if (!admin) return null;

  const { data: profile } = await admin
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .maybeSingle();

  const role = profile?.role as string | undefined;
  if (!isAllowedAdminRole(role)) return null;

  return {
    userId: user.id,
    email: user.email ?? "",
    role,
    displayName: String(profile?.display_name || (role === "demo" ? "Juri Demo" : "Admin")),
  };
}

export async function requireOwnerAdmin(): Promise<
  { ok: true; session: AdminSession } | { ok: false; status: 401 | 403; error: string }
> {
  const auth = await requireAdminSession();
  if (!auth.ok) return auth;
  if (auth.session.role !== "admin") {
    return {
      ok: false,
      status: 403,
      error: "Aksi ini tidak diizinkan untuk akun demo.",
    };
  }
  return auth;
}

export async function requireAdminSession(): Promise<
  { ok: true; session: AdminSession } | { ok: false; status: 401; error: string }
> {
  const session = await getAdminSession();
  if (!session) {
    return { ok: false, status: 401, error: "Sesi admin tidak valid atau sudah habis." };
  }
  return { ok: true, session };
}

export function createSessionExpiryCookie() {
  return {
    name: SESSION_COOKIE,
    value: String(Date.now() + MAX_SESSION_MS),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 8 * 60 * 60,
  };
}

export function clearSessionExpiryCookie() {
  return {
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 0,
  };
}

export function hashLoginKey(raw: string): string {
  return crypto.createHash("sha256").update(raw.trim().toLowerCase()).digest("hex");
}

export async function checkLoginLockout(key: string): Promise<boolean> {
  const admin = getSupabaseAdminClient();
  if (!admin) return false;
  const { data } = await admin
    .from("admin_login_attempts")
    .select("locked_until")
    .eq("key", hashLoginKey(key))
    .maybeSingle();
  if (!data?.locked_until) return false;
  return new Date(String(data.locked_until)).getTime() > Date.now();
}

export async function recordLoginFailure(key: string): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  const h = hashLoginKey(key);
  const { data } = await admin
    .from("admin_login_attempts")
    .select("fail_count")
    .eq("key", h)
    .maybeSingle();
  const nextCount = (Number(data?.fail_count) || 0) + 1;
  const lockedUntil =
    nextCount >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
  await admin.from("admin_login_attempts").upsert({
    key: h,
    fail_count: nextCount >= 5 ? 0 : nextCount,
    locked_until: lockedUntil,
    updated_at: new Date().toISOString(),
  });
}

export async function clearLoginFailures(key: string): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  await admin.from("admin_login_attempts").delete().eq("key", hashLoginKey(key));
}

export async function logAdminAction(
  session: AdminSession,
  action: string,
  entity: string,
  entityId: string | null,
  details: Record<string, unknown> = {}
): Promise<void> {
  const admin = getSupabaseAdminClient();
  if (!admin) return;
  await admin.from("admin_audit_logs").insert({
    actor_id: session.userId,
    actor_role: session.role,
    action,
    entity,
    entity_id: entityId,
    details,
  });
}

export function getAdminPathPrefix(): string | null {
  const p = process.env.ADMIN_PATH?.trim();
  if (!p || p.length < 24 || !/^[a-z0-9-]+$/.test(p)) return null;
  return `/${p}`;
}
