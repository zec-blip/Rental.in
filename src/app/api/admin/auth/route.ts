import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  checkLoginLockout,
  clearLoginFailures,
  clearSessionExpiryCookie,
  createSessionExpiryCookie,
  getAdminSession,
  logAdminAction,
  recordLoginFailure,
} from "@/lib/admin/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const LoginSchema = z.object({
  identifier: z.string().trim().min(3).max(120),
  password: z.string().min(1).max(200),
  totpCode: z.string().trim().regex(/^\d{6}$/).optional(),
});

function resolveEmailFromIdentifier(raw: string): string | null {
  if (raw.includes("@")) return raw.toLowerCase();
  const mapRaw = process.env.ADMIN_LOGIN_EMAIL_MAP;
  if (!mapRaw) return null;
  try {
    const parsed = JSON.parse(mapRaw) as Record<string, string>;
    return parsed[raw] ?? parsed[raw.toUpperCase()] ?? null;
  } catch {
    return null;
  }
}

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  return NextResponse.json({ ok: true, session });
}

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const body = await request.json().catch(() => null);
  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Login gagal." }, { status: 401 });
  }

  const ipKey = `ip:${ip}`;
  const acctKey = `acct:${parsed.data.identifier.toLowerCase()}`;

  if ((await checkLoginLockout(ipKey)) || (await checkLoginLockout(acctKey))) {
    return NextResponse.json(
      { ok: false, error: "Login gagal. Terlalu banyak percobaan, coba 15 menit lagi." },
      { status: 429 }
    );
  }

  const email = resolveEmailFromIdentifier(parsed.data.identifier);
  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!email || !supabase || !admin) {
    await recordLoginFailure(ipKey);
    await recordLoginFailure(acctKey);
    return NextResponse.json({ ok: false, error: "Login gagal." }, { status: 401 });
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    await recordLoginFailure(ipKey);
    await recordLoginFailure(acctKey);
    return NextResponse.json({ ok: false, error: "Login gagal." }, { status: 401 });
  }

  // Enforce admin role
  const { data: profile } = await admin
    .from("profiles")
    .select("role, display_name")
    .eq("id", data.user.id)
    .maybeSingle();

  const role = String(profile?.role ?? "");
  if (role !== "admin" && role !== "demo") {
    await supabase.auth.signOut();
    await recordLoginFailure(ipKey);
    await recordLoginFailure(acctKey);
    return NextResponse.json({ ok: false, error: "Login gagal." }, { status: 401 });
  }

  // Enforce TOTP MFA ONLY for real owner ('admin') — 'demo' role skips 2FA
  if (role === "admin") {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totpFactor = factors?.totp?.find((f) => f.status === "verified");
    if (totpFactor) {
      if (!parsed.data.totpCode) {
        return NextResponse.json(
          { ok: false, mfaRequired: true, error: "Masukkan kode 6 digit dari aplikasi authenticator." },
          { status: 401 }
        );
      }
      const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
        factorId: totpFactor.id,
      });
      if (chErr || !challenge) {
        await recordLoginFailure(acctKey);
        return NextResponse.json({ ok: false, error: "Login gagal." }, { status: 401 });
      }
      const { error: vErr } = await supabase.auth.mfa.verify({
        factorId: totpFactor.id,
        challengeId: challenge.id,
        code: parsed.data.totpCode,
      });
      if (vErr) {
        await recordLoginFailure(acctKey);
        return NextResponse.json({ ok: false, error: "Login gagal." }, { status: 401 });
      }
    }
  }

  await clearLoginFailures(ipKey);
  await clearLoginFailures(acctKey);

  const resolvedRole = role as "admin" | "demo";
  const displayName = String(profile?.display_name || (resolvedRole === "demo" ? "Juri Demo" : "Admin"));
  await logAdminAction(
    { userId: data.user.id, email, role: resolvedRole, displayName },
    "LOGIN",
    "auth",
    data.user.id
  );

  const res = NextResponse.json({
    ok: true,
    role: resolvedRole,
    displayName,
  });
  res.cookies.set(createSessionExpiryCookie());
  return res;
}

export async function DELETE() {
  const supabase = await getSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(clearSessionExpiryCookie());
  return res;
}
