import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAction, requireAdminSession } from "@/lib/admin/auth";
import { parseDuring } from "@/lib/admin/normalize";
import { verifyQrToken } from "@/lib/admin/qr";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const ScanSchema = z.object({
  input: z.string().trim().min(3).max(600),
});

export async function POST(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Database belum tersedia." }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ScanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Input kode atau QR tidak valid." }, { status: 400 });
  }

  const raw = parsed.data.input;
  let bookingCode = raw.toUpperCase();
  let tokenHash: string | null = null;

  // If signed QR token (contains ".")
  if (raw.includes(".")) {
    const check = verifyQrToken(raw);
    if (!check.valid) {
      return NextResponse.json({ ok: false, error: check.reason }, { status: 400 });
    }
    tokenHash = check.hash;

    const { data: used } = await admin
      .from("qr_tokens")
      .select("used_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    if (used?.used_at) {
      return NextResponse.json(
        { ok: false, error: "QR ini sudah pernah dipakai." },
        { status: 409 }
      );
    }

    if (check.payload.k === "food_delivery") {
      const { error } = await admin
        .from("food_orders")
        .update({ status: "delivered" })
        .eq("code", check.payload.r);
      if (error) {
        return NextResponse.json(
          { ok: false, error: "Pesanan makanan tidak ditemukan." },
          { status: 404 }
        );
      }
      await admin.from("qr_tokens").upsert({
        token_hash: tokenHash,
        kind: "food_delivery",
        ref_id: check.payload.r,
        shop_id: check.payload.s ?? null,
        expires_at: new Date(check.payload.e * 1000).toISOString(),
        used_at: new Date().toISOString(),
        used_by: auth.session.userId,
      });
      await logAdminAction(auth.session, "QR_FOOD_DELIVERED", "food_orders", check.payload.r);
      return NextResponse.json({
        ok: true,
        kind: "food_delivery",
        message: "Pesanan berhasil ditandai Sampai.",
        orderId: check.payload.r,
      });
    }

    bookingCode = check.payload.r.toUpperCase();
  }

  // If user typed a Tal.Food Order ID manually (starts with TF-)
  if (bookingCode.startsWith("TF-")) {
    const { data: order } = await admin
      .from("food_orders")
      .select("*")
      .eq("code", bookingCode)
      .maybeSingle();
    if (!order) {
      return NextResponse.json(
        { ok: false, error: `Order ID ${bookingCode} tidak ditemukan.` },
        { status: 404 }
      );
    }
    return NextResponse.json({
      ok: true,
      kind: "food_lookup",
      message: "Pesanan Tal.Food ditemukan.",
      orderId: bookingCode,
      customerName: String(order.customer_name ?? "Pelanggan"),
      paymentStatus: String(order.payment_status ?? "unpaid"),
    });
  }

  // Booking check-in verification
  const { data: booking } = await admin
    .from("bookings")
    .select("*, stations(name)")
    .eq("code", bookingCode)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json(
      { ok: false, error: `Kode booking ${bookingCode} tidak ditemukan.` },
      { status: 404 }
    );
  }

  const range = parseDuring(booking.during);
  const stName =
    (booking.stations as { name?: string } | null)?.name ??
    String(booking.station_id ?? "Meja PS");
  const startAt = range?.startIso ?? "";
  const endAt = range?.endIso ?? "";

  if (booking.status === "cancelled" || booking.status === "expired") {
    return NextResponse.json(
      {
        ok: false,
        bookingCode,
        customerName: String(booking.customer_name ?? ""),
        stationName: stName,
        startAt,
        endAt,
        paymentStatus: String(booking.payment_status ?? "unpaid"),
        error: "Booking sudah dibatalkan atau kedaluwarsa.",
      },
      { status: 400 }
    );
  }
  if (booking.status === "checked_in") {
    return NextResponse.json(
      {
        ok: false,
        bookingCode,
        customerName: String(booking.customer_name ?? ""),
        stationName: stName,
        startAt,
        endAt,
        paymentStatus: String(booking.payment_status ?? "paid"),
        error: "Booking ini sudah check-in sebelumnya.",
      },
      { status: 409 }
    );
  }
  if (booking.payment_status !== "paid") {
    return NextResponse.json(
      {
        ok: false,
        unpaid: true,
        bookingId: String(booking.id),
        bookingCode,
        customerName: String(booking.customer_name ?? ""),
        stationName: stName,
        startAt,
        endAt,
        paymentStatus: String(booking.payment_status ?? "unpaid"),
        error: "Booking belum lunas. Terima pembayaran terlebih dahulu.",
      },
      { status: 402 }
    );
  }

  // Check schedule window (allow 15 minutes early)
  if (range && Date.now() < range.startMs - 15 * 60 * 1000) {
    return NextResponse.json(
      {
        ok: false,
        bookingCode,
        customerName: String(booking.customer_name ?? ""),
        stationName: stName,
        startAt,
        endAt,
        paymentStatus: "paid",
        error: "Belum waktunya check-in. Check-in dibuka 15 menit sebelum jadwal.",
      },
      { status: 400 }
    );
  }

  await admin.from("bookings").update({ status: "checked_in" }).eq("id", booking.id);
  if (tokenHash) {
    await admin.from("qr_tokens").upsert({
      token_hash: tokenHash,
      kind: "booking_checkin",
      ref_id: bookingCode,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      used_at: new Date().toISOString(),
      used_by: auth.session.userId,
    });
  }

  await logAdminAction(auth.session, "QR_CHECKIN", "bookings", bookingCode);

  return NextResponse.json({
    ok: true,
    kind: "booking_checkin",
    message: "Check-in berhasil",
    booking: {
      code: bookingCode,
      customerName: String(booking.customer_name ?? "Pemain"),
      stationName: stName,
      startAt,
      endAt,
      paymentStatus: "paid",
    },
  });
}
