import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAction, requireAdminSession } from "@/lib/admin/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const BookingActionSchema = z.object({
  bookingId: z.string().min(1),
  action: z.enum(["mark_paid", "checkin", "complete", "cancel", "extend"]),
  reason: z.string().trim().max(240).optional(),
  extraMinutes: z.number().int().min(30).max(180).optional(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireAdminSession(["owner", "kasir"]);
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

  const { bookingId, action, reason, extraMinutes } = parsed.data;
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

  let updates: Record<string, unknown> = {};
  if (action === "mark_paid") {
    updates = { payment_status: "paid", status: booking.status === "pending" ? "confirmed" : booking.status };
  } else if (action === "checkin") {
    updates = { status: "checked_in" };
  } else if (action === "complete") {
    updates = { status: "completed" };
  } else if (action === "cancel") {
    updates = { status: "cancelled", cancel_reason: reason };
  } else if (action === "extend") {
    const mins = extraMinutes ?? 60;
    const oldEnd = new Date(String(booking.end_at));
    const newEnd = new Date(oldEnd.getTime() + mins * 60 * 1000);
    // Anti-overlap check: mulai_baru < selesai_lama DAN selesai_baru > mulai_lama
    const { data: conflicts } = await admin
      .from("bookings")
      .select("id")
      .eq("station_id", booking.station_id)
      .neq("id", booking.id)
      .not("status", "in", "(cancelled,completed,expired)")
      .lt("start_at", newEnd.toISOString())
      .gt("end_at", oldEnd.toISOString())
      .limit(1);

    if (conflicts && conflicts.length > 0) {
      return NextResponse.json(
        { ok: false, error: "Tidak bisa diperpanjang: slot berikutnya sudah dibooking." },
        { status: 409 }
      );
    }
    updates = { end_at: newEnd.toISOString() };
  }

  const { error } = await admin.from("bookings").update(updates).eq("id", booking.id);
  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal memperbarui booking." }, { status: 400 });
  }

  await logAdminAction(auth.session, action.toUpperCase(), "bookings", String(booking.code ?? booking.id), {
    reason: reason ?? null,
    extraMinutes: extraMinutes ?? null,
  });

  return NextResponse.json({ ok: true });
}
