import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { parsePgRange } from "@/lib/domain/pgRange";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const RecoverSchema = z.object({
  code: z.string().trim().min(4, "Masukkan kode booking.").max(32),
  last4Wa: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Masukkan 4 digit terakhir nomor WhatsApp."),
});

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, demoMode: true, error: "Mode demo lokal aktif." },
      { status: 501 }
    );
  }

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { ok: false, error: "Konfigurasi server Supabase belum lengkap." },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = RecoverSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." },
      { status: 400 }
    );
  }

  const rawCode = parsed.data.code.toUpperCase();
  const last4 = parsed.data.last4Wa;

  // Support looking up either 6-char booking code or ORD-... order_id
  const { data: booking } = await admin
    .from("bookings")
    .select("*")
    .or(`code.eq.${rawCode},order_id.eq.${rawCode}`)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json(
      { ok: false, error: "Kode booking atau Order ID tidak ditemukan." },
      { status: 404 }
    );
  }

  const phoneDigits = String(booking.customer_phone ?? "").replace(/\D/g, "");
  if (!phoneDigits || !phoneDigits.endsWith(last4)) {
    return NextResponse.json(
      {
        ok: false,
        error: "4 digit terakhir nomor WhatsApp tidak cocok dengan tiket ini.",
      },
      { status: 403 }
    );
  }

  let guestToken = (booking.guest_token as string | null) ?? null;
  if (!guestToken) {
    guestToken = crypto.randomUUID();
    await admin
      .from("bookings")
      .update({ guest_token: guestToken })
      .eq("id", booking.id);
  }

  const range = parsePgRange(booking.during as string | null);
  const response = NextResponse.json({
    ok: true,
    booking: {
      id: String(booking.id),
      code: String(booking.code),
      station_id: String(booking.station_id),
      game_id: (booking.game_id as string | null) ?? null,
      start_at: range?.start_at ?? new Date().toISOString(),
      end_at: range?.end_at ?? new Date().toISOString(),
      party_size: Number(booking.party_size ?? 1),
      status: String(booking.status),
      expires_at: (booking.expires_at as string | null) ?? null,
      amount_idr: Number(booking.amount_idr ?? 0),
      payment_method: (booking.payment_method as string | null) ?? null,
      payment_status: String(booking.payment_status ?? "unpaid"),
      order_id: (booking.order_id as string | null) ?? null,
      paid_at: (booking.paid_at as string | null) ?? null,
      customer_name: (booking.customer_name as string | null) ?? null,
      customer_phone: (booking.customer_phone as string | null) ?? null,
    },
  });

  response.cookies.set("rentalin_guest_token", guestToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });

  return response;
}

