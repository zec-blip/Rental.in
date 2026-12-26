import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("staff_request"),
    bookingCode: z.string().trim().min(4).max(24),
    requestType: z.enum(["stik_tambahan", "ganti_game", "kendala_teknis", "panggil_staf"]),
    note: z.string().trim().max(200).optional(),
  }),
  z.object({
    action: z.literal("match_record"),
    bookingCode: z.string().trim().min(4).max(24),
    gameTitle: z.string().trim().min(1).max(80),
    playerA: z.string().trim().min(1).max(16),
    scoreA: z.number().int().min(0).max(999),
    playerB: z.string().trim().min(1).max(16),
    scoreB: z.number().int().min(0).max(999),
  }),
]);

async function resolveBookingAccess(code: string) {
  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) {
    return { error: "Server Supabase belum lengkap.", status: 500 as const };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("rentalin_guest_token")?.value;

  const { data: booking } = await admin
    .from("bookings")
    .select("*")
    .eq("code", code.toUpperCase())
    .maybeSingle();

  if (!booking) return { error: "Tiket tidak ditemukan.", status: 404 as const };

  const owns =
    (user && booking.user_id === user.id) ||
    (guestToken && booking.guest_token === guestToken);
  if (!owns) return { error: "Tidak memiliki akses.", status: 403 as const };

  return { admin, booking };
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, requests: [], matches: [] });
  }
  const code = request.nextUrl.searchParams.get("code")?.trim();
  if (!code) {
    return NextResponse.json({ ok: false, error: "Kode wajib diisi." }, { status: 400 });
  }

  const resolved = await resolveBookingAccess(code);
  if ("error" in resolved) {
    return NextResponse.json({ ok: false, error: resolved.error }, { status: resolved.status });
  }

  const { admin, booking } = resolved;
  const [reqRes, matchRes] = await Promise.all([
    admin
      .from("staff_requests")
      .select("*")
      .eq("booking_id", booking.id)
      .order("created_at", { ascending: false })
      .limit(15),
    admin
      .from("match_records")
      .select("*")
      .eq("booking_id", booking.id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  return NextResponse.json({
    ok: true,
    requests: reqRes.data ?? [],
    matches: matchRes.data ?? [],
  });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, demoMode: true, error: "Mode demo lokal." },
      { status: 501 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." },
      { status: 400 }
    );
  }

  const resolved = await resolveBookingAccess(parsed.data.bookingCode);
  if ("error" in resolved) {
    return NextResponse.json({ ok: false, error: resolved.error }, { status: resolved.status });
  }

  const { admin, booking } = resolved;
  if (booking.status !== "checked_in") {
    return NextResponse.json(
      { ok: false, error: "Fitur ini hanya aktif setelah check-in di kasir." },
      { status: 409 }
    );
  }

  if (parsed.data.action === "staff_request") {
    // Prevent duplicate rapid spam of the same open request type
    const { data: openExisting } = await admin
      .from("staff_requests")
      .select("id, status")
      .eq("booking_id", booking.id)
      .eq("request_type", parsed.data.requestType)
      .in("status", ["pending", "in_progress"])
      .limit(1);

    if (openExisting && openExisting.length > 0) {
      return NextResponse.json(
        { ok: false, error: "Permintaan yang sama sedang diproses staf." },
        { status: 409 }
      );
    }

    const { data, error } = await admin
      .from("staff_requests")
      .insert({
        booking_id: booking.id,
        station_id: booking.station_id,
        request_type: parsed.data.requestType,
        note: parsed.data.note ?? null,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ ok: true, request: data });
  }

  const { data, error } = await admin
    .from("match_records")
    .insert({
      booking_id: booking.id,
      game_title: parsed.data.gameTitle,
      player_a: parsed.data.playerA,
      score_a: parsed.data.scoreA,
      player_b: parsed.data.playerB,
      score_b: parsed.data.scoreB,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
  }
  return NextResponse.json({ ok: true, match: data });
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Mode demo lokal." }, { status: 501 });
  }
  const code = request.nextUrl.searchParams.get("code")?.trim();
  const matchId = request.nextUrl.searchParams.get("matchId")?.trim();
  if (!code || !matchId) {
    return NextResponse.json({ ok: false, error: "Parameter tidak lengkap." }, { status: 400 });
  }

  const resolved = await resolveBookingAccess(code);
  if ("error" in resolved) {
    return NextResponse.json({ ok: false, error: resolved.error }, { status: resolved.status });
  }

  const { admin, booking } = resolved;
  const { error } = await admin
    .from("match_records")
    .delete()
    .eq("id", matchId)
    .eq("booking_id", booking.id);

  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal membatalkan catatan skor." }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
