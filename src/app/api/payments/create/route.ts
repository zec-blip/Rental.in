import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  ALLOWED_PAYMENT_METHODS,
  finalizeBookingPayment,
  markBookingPaymentExpired,
} from "@/lib/payments/bookingPayment";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const CreatePaymentSchema = z.object({
  bookingCode: z.string().trim().min(4).max(16),
  methodId: z.enum(ALLOWED_PAYMENT_METHODS),
});

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, demoMode: true, error: "Supabase belum dikonfigurasi." },
      { status: 501 }
    );
  }

  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Konfigurasi server Supabase belum lengkap (periksa SUPABASE_SERVICE_ROLE_KEY).",
      },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = CreatePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Permintaan pembayaran tidak valid." },
      { status: 400 }
    );
  }

  const code = parsed.data.bookingCode.toUpperCase();
  const methodId = parsed.data.methodId;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("rentalin_guest_token")?.value;

  if (!user && !guestToken) {
    return NextResponse.json(
      { ok: false, error: "Sesi pemesan tidak ditemukan. Silakan isi nama & WhatsApp dulu." },
      { status: 401 }
    );
  }

  let booking: Record<string, unknown> | null = null;
  if (user) {
    const { data } = await supabase
      .from("bookings")
      .select("*")
      .eq("code", code)
      .maybeSingle();
    booking = (data as Record<string, unknown> | null) ?? null;
  } else if (guestToken) {
    const { data } = await admin
      .from("bookings")
      .select("*")
      .eq("code", code)
      .eq("guest_token", guestToken)
      .maybeSingle();
    booking = (data as Record<string, unknown> | null) ?? null;
  }

  if (!booking) {
    return NextResponse.json(
      { ok: false, error: "Tiket booking tidak ditemukan atau bukan milik sesi ini." },
      { status: 404 }
    );
  }

  const bookingId = String(booking.id);
  const bookingCode = String(booking.code);
  const bookingStatus = String(booking.status);
  const bookingOrderId = (booking.order_id as string | null) ?? null;
  const bookingPaidAt = (booking.paid_at as string | null) ?? null;
  const bookingPaymentMethod = (booking.payment_method as string | null) ?? null;
  const bookingAmountIdr = Number(booking.amount_idr ?? 0);
  const bookingExpiresAt = (booking.expires_at as string | null) ?? null;
  const bookingCreatedAt = (booking.created_at as string | null) ?? null;

  if (bookingStatus === "confirmed" || bookingStatus === "checked_in") {
    return NextResponse.json({
      ok: true,
      alreadyPaid: true,
      orderId: bookingOrderId,
      paidAt: bookingPaidAt,
      method: bookingPaymentMethod ?? methodId,
      amountIdr: bookingAmountIdr,
    });
  }

  if (bookingStatus !== "pending") {
    return NextResponse.json(
      { ok: false, error: "Booking ini sudah dibatalkan atau kedaluwarsa." },
      { status: 409 }
    );
  }

  if (bookingExpiresAt && Date.parse(bookingExpiresAt) <= Date.now()) {
    await markBookingPaymentExpired(admin, bookingId, bookingOrderId);
    return NextResponse.json(
      { ok: false, error: "Batas waktu pembayaran 5 menit telah habis." },
      { status: 410 }
    );
  }

  const orderId =
    bookingOrderId ??
    `ORD-${bookingCode}-${new Date(bookingCreatedAt ?? Date.now())
      .getHours()
      .toString()
      .padStart(2, "0")}${new Date(bookingCreatedAt ?? Date.now())
      .getMinutes()
      .toString()
      .padStart(2, "0")}`;

  const requestedProvider = (process.env.PAYMENT_PROVIDER ?? "sandbox").toLowerCase();
  const midtransKey = process.env.MIDTRANS_SERVER_KEY;
  const xenditKey = process.env.XENDIT_SECRET_KEY;

  // Real Midtrans Snap integration if configured
  if (requestedProvider === "midtrans" && midtransKey) {
    const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
    const endpoint = isProd
      ? "https://app.midtrans.com/snap/v1/transactions"
      : "https://app.sandbox.midtrans.com/snap/v1/transactions";
    const authHeader = `Basic ${Buffer.from(`${midtransKey}:`).toString("base64")}`;

    const midRes = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: Math.max(1000, bookingAmountIdr),
        },
        enabled_payments: [methodId],
        expiry: {
          unit: "minutes",
          duration: 10,
        },
      }),
    });

    const midJson = (await midRes.json().catch(() => ({}))) as Record<string, unknown>;
    if (!midRes.ok) {
      return NextResponse.json(
        { ok: false, error: "Gagal membuat transaksi Midtrans." },
        { status: 502 }
      );
    }

    await admin
      .from("bookings")
      .update({
        order_id: orderId,
        payment_method: methodId,
        payment_provider: "midtrans",
        payment_status: "pending",
        payment_payload: midJson,
      })
      .eq("id", bookingId);

    await admin.from("payment_transactions").insert({
      booking_id: bookingId,
      order_id: orderId,
      provider: "midtrans",
      method: methodId,
      amount_idr: bookingAmountIdr,
      status: "pending",
      raw_payload: midJson,
    });

    return NextResponse.json({
      ok: true,
      mode: "midtrans",
      orderId,
      redirectUrl: midJson.redirect_url ?? null,
      snapToken: midJson.token ?? null,
    });
  }

  // Real Xendit Invoice integration if configured
  if (requestedProvider === "xendit" && xenditKey) {
    const authHeader = `Basic ${Buffer.from(`${xenditKey}:`).toString("base64")}`;
    const xenRes = await fetch("https://api.xendit.co/v2/invoices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        external_id: orderId,
        amount: Math.max(1000, bookingAmountIdr),
        invoice_duration: 600,
        description: `Booking Rental.in ${bookingCode}`,
        currency: "IDR",
      }),
    });

    const xenJson = (await xenRes.json().catch(() => ({}))) as Record<string, unknown>;
    if (!xenRes.ok) {
      return NextResponse.json(
        { ok: false, error: "Gagal membuat invoice Xendit." },
        { status: 502 }
      );
    }

    await admin
      .from("bookings")
      .update({
        order_id: orderId,
        payment_method: methodId,
        payment_provider: "xendit",
        payment_status: "pending",
        payment_payload: xenJson,
      })
      .eq("id", bookingId);

    await admin.from("payment_transactions").insert({
      booking_id: bookingId,
      order_id: orderId,
      provider: "xendit",
      method: methodId,
      amount_idr: bookingAmountIdr,
      status: "pending",
      external_id: (xenJson.id as string | undefined) ?? null,
      raw_payload: xenJson,
    });

    return NextResponse.json({
      ok: true,
      mode: "xendit",
      orderId,
      redirectUrl: xenJson.invoice_url ?? null,
    });
  }

  // ADM-02: Tunai tidak pernah otomatis lunas. Online (QRIS/e-wallet/VA) hanya otomatis LUNAS bila DEMO_AUTO_PAID=true.
  const isCashMethod = String(methodId).toLowerCase().includes("cash") || String(methodId).toLowerCase().includes("tunai");
  const demoAutoPaid = process.env.DEMO_AUTO_PAID === "true";

  if (!isCashMethod && demoAutoPaid) {
    const settled = await finalizeBookingPayment({
      admin,
      bookingId,
      orderId,
      method: methodId,
      provider: "demo_auto",
      rawPayload: {
        mode: "demo_auto",
        method: methodId,
        confirmed_by: "otomatis (demo)",
        confirmed_at: new Date().toISOString(),
      },
    });
    return NextResponse.json({
      ok: true,
      mode: "demo_auto",
      paid: true,
      ...settled,
    });
  }

  // Default (DEMO_AUTO_PAID=false atau tunai): tetap 'pending' / BELUM BAYAR sampai kasir menekan "Terima pembayaran"
  const { error: updErr } = await admin
    .from("bookings")
    .update({
      order_id: orderId,
      payment_method: methodId,
      payment_provider: "manual",
      payment_status: "pending",
      payment_payload: {
        mode: "manual",
        method: methodId,
        requested_by: user?.id ?? guestToken ?? "guest",
        requested_at: new Date().toISOString(),
      },
    })
    .eq("id", bookingId);

  if (updErr) {
    return NextResponse.json(
      { ok: false, error: "Gagal menyimpan metode pembayaran." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    mode: "manual",
    paid: false,
    orderId,
    method: methodId,
    amountIdr: bookingAmountIdr,
    message: "Menunggu konfirmasi pembayaran oleh kasir.",
  });
}

