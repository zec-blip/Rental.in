import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getWibParts, wibDateToMs } from "@/lib/domain/dateFormat";
import { parsePgRange } from "@/lib/domain/pgRange";
import { getOperatingHoursForWib, getPackagePrice } from "@/lib/domain/schedule";
import { validateIndonesianWhatsApp } from "@/lib/domain/whatsapp";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const SAFE_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateHardBookingCode(length = 10): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SAFE_CODE_CHARS[bytes[i] % SAFE_CODE_CHARS.length];
  }
  return out;
}

const GUEST_COOKIE_NAME = "rentalin_guest_token";

const CreateBookingSchema = z.object({
  stationId: z.string().uuid("ID meja tidak valid."),
  startIso: z.string().datetime("Waktu mulai tidak valid."),
  endIso: z.string().datetime("Waktu selesai tidak valid."),
  gameId: z.string().uuid().nullable().optional(),
  partySize: z.number().int().min(1).max(16).default(1),
  customerName: z.string().trim().max(40).optional(),
  customerPhone: z.string().trim().max(24).optional(),
  idempotencyKey: z.string().trim().min(8).max(80).optional(),
});

function formatBookingRow(row: Record<string, unknown>) {
  const parsed = parsePgRange(row.during as string | null);
  const payload =
    typeof row.payment_payload === "object" && row.payment_payload
      ? (row.payment_payload as {
          cancel_reason?: string;
          cancelled_at?: string;
          refund_status?: string;
        })
      : null;
  return {
    id: row.id as string,
    code: row.code as string,
    station_id: row.station_id as string,
    user_id: (row.user_id as string | null) ?? null,
    lobby_id: (row.lobby_id as string | null) ?? null,
    game_id: (row.game_id as string | null) ?? null,
    start_at: parsed?.start_at ?? new Date().toISOString(),
    end_at: parsed?.end_at ?? new Date().toISOString(),
    party_size: Number(row.party_size ?? 1),
    status: row.status as string,
    expires_at: (row.expires_at as string | null) ?? null,
    amount_idr: Number(row.amount_idr ?? 0),
    payment_method: (row.payment_method as string | null) ?? null,
    payment_status: (row.payment_status as string | undefined) ?? "unpaid",
    order_id: (row.order_id as string | null) ?? null,
    paid_at: (row.paid_at as string | null) ?? null,
    customer_name: (row.customer_name as string | null) ?? null,
    customer_phone: (row.customer_phone as string | null) ?? null,
    cancel_reason: payload?.cancel_reason ?? null,
    cancelled_at: payload?.cancelled_at ?? null,
    refund_status: payload?.refund_status ?? null,
    admin_whatsapp: null as string | null,
  };
}

async function hydrateCancelReason(booking: ReturnType<typeof formatBookingRow>) {
  if (booking.status !== "cancelled") return booking;
  const admin = getSupabaseAdminClient();
  if (!admin) return booking;
  let next = booking;
  if (!next.cancel_reason) {
    const { data } = await admin
      .from("admin_audit_logs")
      .select("details, created_at")
      .eq("entity", "bookings")
      .eq("entity_id", booking.code)
      .eq("action", "CANCEL")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const reason = (data?.details as { reason?: string } | null)?.reason;
    if (reason) next = { ...next, cancel_reason: String(reason) };
    if (!next.cancelled_at && data?.created_at) {
      next = { ...next, cancelled_at: String(data.created_at) };
    }
  }
  const { data: settings } = await admin
    .from("venue_settings")
    .select("value")
    .eq("key", "operating_hours")
    .maybeSingle();
  const wa = (settings?.value as { admin_whatsapp?: string; whatsapp?: string } | null);
  const adminWa = wa?.admin_whatsapp || wa?.whatsapp || null;
  if (adminWa) next = { ...next, admin_whatsapp: String(adminWa) };
  return next;
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, demoMode: true, error: "Supabase belum dikonfigurasi." },
      { status: 501 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "Supabase client gagal." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const code = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();

  if (user) {
    let query = supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (code) {
      query = query.eq("code", code).limit(1);
    } else {
      query = query.limit(50);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 400 });
    }

    const rows = (data ?? []).map((r) => formatBookingRow(r as Record<string, unknown>));
    if (code) {
      if (!rows[0]) {
        return NextResponse.json({ ok: false, error: "Tiket tidak ditemukan." }, { status: 404 });
      }
      return NextResponse.json({ ok: true, booking: await hydrateCancelReason(rows[0]) });
    }

    return NextResponse.json({ ok: true, bookings: rows });
  }

  // Fallback: Guest token cookie lookup when Anonymous Sign-Ins is disabled
  const cookieStore = await cookies();
  const guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  const admin = getSupabaseAdminClient();
  if (!guestToken || !admin) {
    return NextResponse.json(
      { ok: false, error: "Sesi pemesan tidak ditemukan." },
      { status: 401 }
    );
  }

  let guestQuery = admin
    .from("bookings")
    .select("*")
    .eq("guest_token", guestToken)
    .order("created_at", { ascending: false });

  if (code) {
    guestQuery = guestQuery.eq("code", code).limit(1);
  } else {
    guestQuery = guestQuery.limit(20);
  }

  const { data: guestRows, error: guestErr } = await guestQuery;
  if (guestErr) {
    return NextResponse.json({ ok: false, error: guestErr.message }, { status: 400 });
  }

  const formatted = (guestRows ?? []).map((r) =>
    formatBookingRow(r as Record<string, unknown>)
  );
  if (code) {
    if (!formatted[0]) {
      return NextResponse.json({ ok: false, error: "Tiket tidak ditemukan." }, { status: 404 });
    }
    return NextResponse.json({ ok: true, booking: await hydrateCancelReason(formatted[0]) });
  }

  return NextResponse.json({ ok: true, bookings: formatted });
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, demoMode: true, error: "Supabase belum dikonfigurasi." },
      { status: 501 }
    );
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ ok: false, error: "Supabase client gagal." }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Data booking tidak valid." },
      { status: 400 }
    );
  }

  const {
    stationId,
    startIso,
    endIso,
    gameId,
    partySize,
    customerName,
    customerPhone,
  } = parsed.data;

  const serverNowMs = Date.now();
  const startMsCheck = Date.parse(startIso);
  const endMsCheck = Date.parse(endIso);
  if (
    Number.isNaN(startMsCheck) ||
    Number.isNaN(endMsCheck) ||
    (endMsCheck - startMsCheck) / 60000 < 60
  ) {
    return NextResponse.json(
      { ok: false, error: "Minimal durasi paket bermain adalah 1 jam (60 menit)." },
      { status: 400 }
    );
  }
  if (startMsCheck < serverNowMs - 60_000) {
    return NextResponse.json(
      { ok: false, error: "Tidak dapat booking pada jam yang sudah lewat (WIB)." },
      { status: 400 }
    );
  }
  const startWibParts = getWibParts(startMsCheck);
  const dayHours = getOperatingHoursForWib(
    startWibParts.year,
    startWibParts.month,
    startWibParts.day
  );
  const dayStartMs = wibDateToMs(
    startWibParts.year,
    startWibParts.month,
    startWibParts.day,
    0,
    0
  );
  const endMinutesRel = Math.round((endMsCheck - dayStartMs) / 60000);
  if (
    startWibParts.minutesOfDay < dayHours.openMin ||
    endMinutesRel > dayHours.closeMin ||
    endMsCheck <= startMsCheck
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: `Jam booking untuk hari tersebut harus berada di antara ${dayHours.openLabel} hingga ${dayHours.closeLabel} WIB.`,
      },
      { status: 400 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data, error } = await supabase.rpc("create_booking_v2", {
      p_station_id: stationId,
      p_start: startIso,
      p_end: endIso,
      p_game_id: gameId ?? null,
      p_party: partySize,
      p_initial_status: "pending",
      p_customer_name: customerName ?? null,
      p_customer_phone: customerPhone ?? null,
    });

    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: error?.message ?? "Gagal membuat booking." },
        { status: 409 }
      );
    }

    return NextResponse.json({
      ok: true,
      booking: formatBookingRow(data as Record<string, unknown>),
    });
  }

  // Fallback when Anonymous Sign-Ins is disabled in Supabase: use server guest_token cookie + admin client
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Aktifkan 'Allow anonymous sign-ins' di Supabase Auth atau isi SUPABASE_SERVICE_ROLE_KEY di .env.local.",
      },
      { status: 401 }
    );
  }

  const cleanName = customerName?.trim() ?? "";
  const cleanPhone = customerPhone?.trim() ?? "";
  const waCheck = validateIndonesianWhatsApp(cleanPhone);
  if (cleanName.length < 2 || !waCheck.valid) {
    return NextResponse.json(
      {
        ok: false,
        error: waCheck.error ?? "Isi nama dan nomor WhatsApp Indonesia yang valid.",
      },
      { status: 400 }
    );
  }

  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);
  const minutes = (endMs - startMs) / 60000;
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || minutes < 15) {
    return NextResponse.json(
      { ok: false, error: "Minimal durasi bermain adalah 15 menit." },
      { status: 400 }
    );
  }

  const cookieStore = await cookies();
  let guestToken = cookieStore.get(GUEST_COOKIE_NAME)?.value;
  const shouldSetCookie = !guestToken;
  if (!guestToken) {
    guestToken = crypto.randomUUID();
  }

  const idempotencyKey = parsed.data.idempotencyKey;

  // Fire-and-forget stale cleanup so booking submit stays fast
  void admin.rpc("expire_stale_records");

  // Idempotency guard: duplicate retry returns the exact same booking
  if (idempotencyKey) {
    const { data: existingIdem } = await admin
      .from("bookings")
      .select("*")
      .contains("payment_payload", { idempotency_key: idempotencyKey })
      .limit(1)
      .maybeSingle();
    if (existingIdem) {
      return NextResponse.json({
        ok: true,
        idempotent: true,
        booking: formatBookingRow(existingIdem as Record<string, unknown>),
      });
    }
  }

  // Parallelized DB checks: pending limit + station status + overlap guard
  const [{ count: pendingCount }, { data: station }, { data: existingOnStation }] =
    await Promise.all([
      admin
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .eq("guest_token", guestToken)
        .eq("status", "pending"),
      admin
        .from("stations")
        .select("id, price_per_hour, is_active")
        .eq("id", stationId)
        .maybeSingle(),
      admin
        .from("bookings")
        .select("id, during, status")
        .eq("station_id", stationId)
        .in("status", ["pending", "confirmed", "checked_in"]),
    ]);

  if ((pendingCount ?? 0) >= 2) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Kamu masih punya 2 booking yang belum dibayar. Selesaikan atau tunggu 5 menit dulu ya.",
      },
      { status: 429 }
    );
  }

  if (!station || !station.is_active) {
    return NextResponse.json(
      { ok: false, error: "Meja sedang dalam perawatan." },
      { status: 409 }
    );
  }

  const hasOverlap = (existingOnStation ?? []).some((row) => {
    const r = parsePgRange(row.during as string | null);
    if (!r) return false;
    return Date.parse(r.start_at) < endMs && Date.parse(r.end_at) > startMs;
  });
  if (hasOverlap) {
    return NextResponse.json(
      { ok: false, error: "Yah, baru saja diambil orang di jam tersebut." },
      { status: 409 }
    );
  }

  const bookingCode = generateHardBookingCode(14);
  const entropyHex = crypto.randomBytes(6).toString("hex").toUpperCase();
  const orderId = `ORD-${bookingCode}-${entropyHex}`;
  const amountIdr = getPackagePrice(
    Number(station.price_per_hour),
    Math.round(minutes)
  );

  const { data: inserted, error: insertErr } = await admin
    .from("bookings")
    .insert({
      code: bookingCode,
      station_id: stationId,
      user_id: null,
      guest_token: guestToken,
      game_id: gameId ?? null,
      during: `[${new Date(startMs).toISOString()},${new Date(endMs).toISOString()})`,
      status: "pending",
      party_size: Math.max(1, partySize),
      expires_at: new Date(Date.now() + 5 * 60000).toISOString(),
      amount_idr: amountIdr,
      payment_status: "unpaid",
      order_id: orderId,
      customer_name: cleanName.slice(0, 40),
      customer_phone: cleanPhone.slice(0, 24),
      ...(idempotencyKey ? { payment_payload: { idempotency_key: idempotencyKey } } : {}),
    })
    .select("*")
    .single();

  if (insertErr || !inserted) {
    const isConflict = insertErr?.code === "23P01";
    return NextResponse.json(
      {
        ok: false,
        error: isConflict
          ? "Yah, baru saja diambil orang di jam tersebut."
          : insertErr?.message ?? "Gagal membuat booking.",
      },
      { status: 409 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    booking: formatBookingRow(inserted as Record<string, unknown>),
  });

  if (shouldSetCookie) {
    response.cookies.set(GUEST_COOKIE_NAME, guestToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }

  return response;
}
