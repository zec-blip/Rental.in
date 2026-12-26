import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAction, requireAdminSession } from "@/lib/admin/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const Schema = z.object({
  id: z.string().min(1),
  status: z.enum(["terkirim", "diproses", "selesai"]),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Database belum tersedia." }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Data panggilan staf tidak valid." }, { status: 400 });
  }

  const { error } = await admin
    .from("staff_requests")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id);

  if (error) {
    console.error("[admin/staff-requests] update error:", error.code, error.message);
    return NextResponse.json(
      { ok: false, error: "Panggilan gagal diproses, coba lagi." },
      { status: 400 }
    );
  }

  await logAdminAction(auth.session, "STAFF_REQUEST_STATUS", "staff_requests", parsed.data.id, {
    status: parsed.data.status,
  });

  return NextResponse.json({ ok: true });
}
