import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { signQrToken } from "@/lib/admin/qr";
import { parsePgRange } from "@/lib/domain/pgRange";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

function normalizeDigits(raw: string): string {
  return raw.replace(/\D/g, "");
}

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const rawCode = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();
  const waVerify = request.nextUrl.searchParams.get("wa")?.trim() ?? "";
  if (!rawCode || rawCode.length < 4 || rawCode.length > 24) {
    return NextResponse.json({ ok: false, error: "Kode booking tidak valid." }, { status: 400 });
  }

  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json({ ok: false, error: "Database belum tersedia." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("rentalin_guest_token")?.value;

  const { data: booking } = await admin
    .from("bookings")
    .select(
      "id, code, status, payment_status, payment_method, during, user_id, guest_token, paid_at, customer_phone"
    )
    .eq("code", rawCode)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ ok: false, error: "Booking tidak ditemukan." }, { status: 404 });
  }

  // Ownership check (never bypass!): owner user, matching guest cookie, admin session, or matching WA last-4 digits
  let owns =
    Boolean(user && booking.user_id && booking.user_id === user.id) ||
    Boolean(guestToken && booking.guest_token && booking.guest_token === guestToken);

  if (!owns && user) {
    const { data: prof } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (prof?.role === "admin") owns = true;
  }

  if (!owns && waVerify) {
    const bookingDigits = normalizeDigits(String(booking.customer_phone ?? ""));
    const inputDigits = normalizeDigits(waVerify);
    if (
      inputDigits.length >= 4 &&
      bookingDigits.length >= 4 &&
      (bookingDigits.endsWith(inputDigits) || bookingDigits === inputDigits)
    ) {
      owns = true;
    }
  }

  if (!owns) {
    return NextResponse.json(
      {
        ok: false,
        needsVerification: true,
        error: "Sesi browser tidak cocok. Verifikasi 4 digit terakhir nomor WhatsApp pemesan untuk menampilkan QR.",
      },
      { status: 403 }
    );
  }

  if (booking.status === "checked_in") {
    return NextResponse.json({
      ok: true,
      checkedIn: true,
      code: booking.code,
      checkedInAt: booking.paid_at ?? new Date().toISOString(),
    });
  }

  if (booking.status === "cancelled" || booking.status === "done" || booking.status === "no_show") {
    return NextResponse.json({
      ok: false,
      error: "Booking ini sudah selesai atau dibatalkan.",
    });
  }

  const range = parsePgRange(booking.during as string | null);
  if (range && Date.parse(range.end_at) <= Date.now()) {
    return NextResponse.json({
      ok: false,
      expired: true,
      error: "Jadwal booking sudah lewat (kedaluwarsa).",
    });
  }

  const isEligibleForQr =
    booking.payment_status === "paid" ||
    booking.status === "confirmed" ||
    String(booking.payment_method ?? "").toLowerCase() === "cash";

  if (!isEligibleForQr) {
    return NextResponse.json({
      ok: true,
      checkedIn: false,
      eligible: false,
      code: booking.code,
      qrDataUrl: null,
    });
  }

  const endSec = range
    ? Math.floor(Date.parse(range.end_at) / 1000) + 3600
    : Math.floor(Date.now() / 1000) + 24 * 3600;
  const expirySec = Math.max(Math.floor(Date.now() / 1000) + 3600, endSec);

  let token: string | null = null;
  try {
    const { data: existing } = await admin
      .from("qr_tokens")
      .select("token, expires_at")
      .eq("kind", "booking_checkin")
      .eq("ref_id", String(booking.code))
      .is("used_at", null)
      .maybeSingle();

    if (
      existing?.token &&
      typeof existing.token === "string" &&
      Date.parse(String(existing.expires_at)) > Date.now()
    ) {
      token = existing.token;
    }
  } catch {
    // ignore
  }

  if (!token) {
    const generated = signQrToken({
      k: "booking_checkin",
      r: String(booking.code),
      e: expirySec,
    });
    token = generated.token;
    await admin
      .from("qr_tokens")
      .upsert({
        token_hash: generated.hash,
        kind: "booking_checkin",
        ref_id: String(booking.code),
        expires_at: new Date(expirySec * 1000).toISOString(),
        token,
      })
      .then(() => undefined, () => undefined);
  }

  const qrDataUrl = await QRCode.toDataURL(token, {
    width: 320,
    margin: 4,
    errorCorrectionLevel: "M",
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });

  return NextResponse.json({
    ok: true,
    checkedIn: false,
    eligible: true,
    code: booking.code,
    isCash:
      String(booking.payment_method ?? "").toLowerCase() === "cash" &&
      booking.payment_status !== "paid",
    qrDataUrl,
  });
}
