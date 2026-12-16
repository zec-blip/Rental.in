import type { SupabaseClient } from "@supabase/supabase-js";
import { parsePgRange } from "@/lib/domain/pgRange";

export const ALLOWED_PAYMENT_METHODS = [
  "qris",
  "gopay",
  "dana",
  "shopeepay",
  "ovo",
  "bca",
  "mandiri",
  "bri",
  "bni",
] as const;

export type AllowedPaymentMethod = (typeof ALLOWED_PAYMENT_METHODS)[number];

export interface FinalizePaymentInput {
  admin: SupabaseClient;
  bookingId: string;
  orderId: string;
  method: string;
  provider: string;
  externalId?: string | null;
  rawPayload?: Record<string, unknown> | null;
}

export async function finalizeBookingPayment({
  admin,
  bookingId,
  orderId,
  method,
  provider,
  externalId = null,
  rawPayload = null,
}: FinalizePaymentInput) {
  const { data: booking, error: fetchErr } = await admin
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .single();

  if (fetchErr || !booking) {
    throw new Error("Booking tidak ditemukan.");
  }

  const paidAtIso = booking.paid_at ?? new Date().toISOString();

  if (booking.status !== "confirmed" && booking.status !== "checked_in") {
    const { error: updateErr } = await admin
      .from("bookings")
      .update({
        status: "confirmed",
        payment_status: "paid",
        payment_method: method,
        payment_provider: provider,
        order_id: orderId,
        paid_at: paidAtIso,
        payment_payload: rawPayload,
      })
      .eq("id", booking.id);

    if (updateErr) {
      throw new Error(updateErr.message);
    }
  }

  // Upsert audit transaction
  const { data: existingTx } = await admin
    .from("payment_transactions")
    .select("id")
    .eq("order_id", orderId)
    .maybeSingle();

  if (existingTx) {
    await admin
      .from("payment_transactions")
      .update({
        status: "paid",
        method,
        provider,
        external_id: externalId,
        raw_payload: rawPayload,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existingTx.id);
  } else {
    await admin.from("payment_transactions").insert({
      booking_id: booking.id,
      order_id: orderId,
      provider,
      method,
      amount_idr: booking.amount_idr ?? 0,
      status: "paid",
      external_id: externalId,
      raw_payload: rawPayload,
    });
  }

  // If booking starts within 10 minutes (or is currently active), reflect live session on floor map
  const parsedRange = parsePgRange(booking.during);
  if (parsedRange) {
    const startMs = Date.parse(parsedRange.start_at);
    const endMs = Date.parse(parsedRange.end_at);
    const now = Date.now();
    if (startMs <= now + 10 * 60000 && endMs > now) {
      const { data: openSession } = await admin
        .from("sessions")
        .select("id")
        .eq("station_id", booking.station_id)
        .is("closed_at", null)
        .maybeSingle();

      if (!openSession) {
        await admin.from("sessions").insert({
          station_id: booking.station_id,
          booking_id: booking.id,
          started_at: parsedRange.start_at,
          ends_at: parsedRange.end_at,
        });
      }
    }
  }

  return {
    bookingId: booking.id,
    code: booking.code as string,
    orderId,
    paidAt: paidAtIso,
    amountIdr: booking.amount_idr as number,
    method,
    provider,
  };
}

export async function markBookingPaymentExpired(
  admin: SupabaseClient,
  bookingId: string,
  orderId?: string | null,
  rawPayload?: Record<string, unknown> | null
) {
  await admin
    .from("bookings")
    .update({
      status: "cancelled",
      payment_status: "expired",
    })
    .eq("id", bookingId)
    .eq("status", "pending");

  if (orderId) {
    await admin
      .from("payment_transactions")
      .update({
        status: "expired",
        raw_payload: rawPayload ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("order_id", orderId);
  }
}

