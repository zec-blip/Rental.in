import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  finalizeBookingPayment,
  markBookingPaymentExpired,
} from "@/lib/payments/bookingPayment";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(request: NextRequest) {
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Supabase admin client belum dikonfigurasi." },
      { status: 500 }
    );
  }

  const payload = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!payload) {
    return NextResponse.json({ ok: false, error: "Payload tidak valid." }, { status: 400 });
  }

  // 1. Xendit callback verification
  const xenditTokenHeader = request.headers.get("x-callback-token");
  if (xenditTokenHeader !== null) {
    const expectedToken = process.env.XENDIT_WEBHOOK_TOKEN;
    if (!expectedToken || !timingSafeEquals(xenditTokenHeader, expectedToken)) {
      return NextResponse.json({ ok: false, error: "Unauthorized webhook." }, { status: 401 });
    }

    const orderId = String(payload.external_id ?? "");
    const status = String(payload.status ?? "").toUpperCase();
    const method = String(
      payload.payment_channel ?? payload.payment_method ?? "qris"
    ).toLowerCase();

    const { data: booking } = await admin
      .from("bookings")
      .select("id, order_id")
      .eq("order_id", orderId)
      .maybeSingle();

    if (!booking) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    if (status === "PAID" || status === "SETTLED") {
      await finalizeBookingPayment({
        admin,
        bookingId: booking.id,
        orderId,
        method,
        provider: "xendit",
        externalId: payload.id ? String(payload.id) : null,
        rawPayload: payload,
      });
    } else if (status === "EXPIRED") {
      await markBookingPaymentExpired(admin, booking.id, orderId, payload);
    }

    return NextResponse.json({ ok: true });
  }

  // 2. Midtrans callback verification
  const midtransKey = process.env.MIDTRANS_SERVER_KEY;
  const signatureKey = String(payload.signature_key ?? "");
  const orderId = String(payload.order_id ?? "");
  const statusCode = String(payload.status_code ?? "");
  const grossAmount = String(payload.gross_amount ?? "");

  if (!midtransKey || !signatureKey || !orderId) {
    return NextResponse.json(
      { ok: false, error: "Webhook signature atau konfigurasi gateway tidak valid." },
      { status: 401 }
    );
  }

  const expectedSig = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${midtransKey}`)
    .digest("hex");

  if (!timingSafeEquals(signatureKey, expectedSig)) {
    return NextResponse.json({ ok: false, error: "Signature tidak valid." }, { status: 401 });
  }

  const { data: booking } = await admin
    .from("bookings")
    .select("id, payment_method")
    .eq("order_id", orderId)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const txStatus = String(payload.transaction_status ?? "").toLowerCase();
  const fraudStatus = String(payload.fraud_status ?? "").toLowerCase();
  const method = String(
    payload.payment_type ?? booking.payment_method ?? "qris"
  ).toLowerCase();

  if (
    txStatus === "settlement" ||
    (txStatus === "capture" && fraudStatus !== "challenge")
  ) {
    await finalizeBookingPayment({
      admin,
      bookingId: booking.id,
      orderId,
      method,
      provider: "midtrans",
      externalId: payload.transaction_id ? String(payload.transaction_id) : null,
      rawPayload: payload,
    });
  } else if (txStatus === "expire" || txStatus === "cancel" || txStatus === "deny") {
    await markBookingPaymentExpired(admin, booking.id, orderId, payload);
  }

  return NextResponse.json({ ok: true });
}

