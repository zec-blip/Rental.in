import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAction, requireAdminSession } from "@/lib/admin/auth";
import { formatPgRange, parseDuring } from "@/lib/admin/normalize";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const BookingActionSchema = z.object({
  bookingId: z.string().min(1),
  action: z.enum(["mark_paid", "mark_refunded", "checkin", "complete", "cancel", "no_show", "extend", "move"]),
  reason: z.string().trim().max(240).optional(),
  internalNote: z.string().trim().max(300).optional(),
  paymentMethod: z.string().trim().max(40).optional(),
  extraMinutes: z.number().int().min(30).max(180).optional(),
  targetStationId: z.string().min(1).optional(),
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
  const parsed = BookingActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Payload booking tidak valid." }, { status: 400 });
  }

  const { bookingId, action, reason, internalNote, paymentMethod, extraMinutes, targetStationId } = parsed.data;
  const { data: booking } = await admin
    .from("bookings")
    .select("*")
    .eq("id", bookingId)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json({ ok: false, error: "Booking tidak ditemukan." }, { status: 404 });
  }

  if (action === "cancel" && !reason) {
    return NextResponse.json({ ok: false, error: "Alasan pembatalan wajib diisi." }, { status: 400 });
  }

  const range = parseDuring(booking.during);
  let updates: Record<string, unknown> = {};

  if (action === "mark_paid") {
    const nowIso = new Date().toISOString();
    const chosenMethod = paymentMethod || String(booking.payment_method ?? "cash");
    updates = {
      payment_status: "paid",
      payment_method: chosenMethod,
      paid_at: nowIso,
      payment_payload: {
        ...(typeof booking.payment_payload === "object" && booking.payment_payload ? booking.payment_payload : {}),
        mode: "manual",
        method: chosenMethod,
        confirmed_by: auth.session.displayName || auth.session.userId,
        confirmed_by_id: auth.session.userId,
        confirmed_at: nowIso,
      },
      status: booking.status === "pending" ? "confirmed" : booking.status,
    };
  } else if (action === "checkin") {
    updates = { status: "checked_in" };
  } else if (action === "complete") {
    updates = { status: "done" };
  } else if (action === "no_show") {
    updates = { status: "no_show" };
  } else if (action === "mark_refunded") {
    const nowIso = new Date().toISOString();
    updates = {
      payment_payload: {
        ...(typeof booking.payment_payload === "object" && booking.payment_payload ? booking.payment_payload : {}),
        refund_status: "refunded",
        refunded_at: nowIso,
        refunded_by: auth.session.displayName || auth.session.userId,
      },
    };
  } else if (action === "cancel") {
    updates = {
      status: "cancelled",
      payment_payload: {
        ...(typeof booking.payment_payload === "object" && booking.payment_payload ? booking.payment_payload : {}),
        cancel_reason: reason ?? "Dibatalkan oleh admin.",
        cancelled_at: new Date().toISOString(),
        cancelled_by: auth.session.displayName || auth.session.userId,
        refund_status: booking.payment_status === "paid" ? "pending" : "none",
      },
    };
  } else if (action === "extend") {
    if (!range) {
      return NextResponse.json(
        { ok: false, error: "Jadwal booking tidak valid untuk diperpanjang." },
        { status: 400 }
      );
    }
    const mins = extraMinutes ?? 60;
    const newEndMs = range.endMs + mins * 60 * 1000;

    // Anti-overlap check against all active bookings on same station
    const { data: others } = await admin
      .from("bookings")
      .select("id, during, status")
      .eq("station_id", booking.station_id)
      .neq("id", booking.id)
      .in("status", ["pending", "confirmed", "checked_in"]);

    const conflict = (others ?? []).find((o) => {
      const r = parseDuring(o.during);
      if (!r) return false;
      return r.startMs < newEndMs && r.endMs > range.endMs;
    });

    if (conflict) {
      return NextResponse.json(
        { ok: false, error: "Tidak bisa diperpanjang: slot berikutnya sudah dibooking." },
        { status: 409 }
      );
    }
    updates = { during: formatPgRange(range.startMs, newEndMs) };
  } else if (action === "move") {
    if (!targetStationId) {
      return NextResponse.json({ ok: false, error: "Pilih meja tujuan terlebih dahulu." }, { status: 400 });
    }
    if (!range) {
      return NextResponse.json({ ok: false, error: "Jadwal booking tidak valid untuk dipindah." }, { status: 400 });
    }
    const { data: others } = await admin
      .from("bookings")
      .select("id, during, status")
      .eq("station_id", targetStationId)
      .neq("id", booking.id)
      .in("status", ["pending", "confirmed", "checked_in"]);

    const conflict = (others ?? []).find((o) => {
      const r = parseDuring(o.during);
      if (!r) return false;
      return r.startMs < range.endMs && r.endMs > range.startMs;
    });

    if (conflict) {
      return NextResponse.json(
        { ok: false, error: "Meja tujuan sedang terpakai pada jam tersebut." },
        { status: 409 }
      );
    }
    updates = { station_id: targetStationId };
  }

  const { error } = await admin.from("bookings").update(updates).eq("id", booking.id);
  if (error) {
    return NextResponse.json(
      { ok: false, error: `Gagal memperbarui booking (${error.code}): ${error.message}` },
      { status: 400 }
    );
  }

  await logAdminAction(
    auth.session,
    action.toUpperCase(),
    "bookings",
    String(booking.code ?? booking.id),
    {
      reason: reason ?? null,
      internalNote: internalNote ?? null,
      extraMinutes: extraMinutes ?? null,
      targetStationId: targetStationId ?? null,
    }
  );

  return NextResponse.json({ ok: true });
}
