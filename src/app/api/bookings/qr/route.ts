import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { signQrToken } from "@/lib/admin/qr";
import { parsePgRange } from "@/lib/domain/pgRange";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const rawCode = request.nextUrl.searchParams.get("code")?.trim().toUpperCase();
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
    .select("id, code, status, payment_status, payment_method, during, user_id, guest_token, paid_at")
    .eq("code", rawCode)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ ok: false, error: "Booking tidak ditemukan." }, { status: 404 });
  }

  const owns =
    (user && booking.user_id === user.id) ||
    (guestToken && booking.guest_token === guestToken);
  if (!owns) {
    return NextResponse.json({ ok: false, error: "Tidak memiliki akses ke tiket ini." }, { status: 403 });
  }

  // Already checked-in -> hide QR completely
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

  const range = parsePgRange(booking.during as string | null);
  const endSec = range
    ? Math.floor(Date.parse(range.end_at) / 1000) + 3600
    : Math.floor(Date.now() / 1000) + 24 * 3600;
  const expirySec = Math.max(Math.floor(Date.now() / 1000) + 3600, endSec);

  // Random signed token with NO personal data
  const { token } = signQrToken({
    k: "booking_checkin",
    r: String(booking.code),
    e: expirySec,
  });

  // Real scannable QR: pure black on pure white, 4-module quiet zone, zero decoration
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
    isCash: String(booking.payment_method ?? "").toLowerCase() === "cash" && booking.payment_status !== "paid",
    qrDataUrl,
  });
}
