import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getWibParts } from "@/lib/domain/dateFormat";
import { parsePgRange } from "@/lib/domain/pgRange";
import { getOperatingHoursForMs } from "@/lib/domain/schedule";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const ExtendSchema = z.object({
  bookingCode: z.string().trim().min(4).max(12),
  extraMinutes: z.union([z.literal(30), z.literal(60)]),
});

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { ok: false, demoMode: true, error: "Mode demo lokal." },
      { status: 501 }
    );
  }

  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json(
      { ok: false, error: "Konfigurasi server Supabase belum lengkap." },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = ExtendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Durasi perpanjangan tidak valid." },
      { status: 400 }
    );
  }

  const code = parsed.data.bookingCode.toUpperCase();
  const extraMs = parsed.data.extraMinutes * 60000;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("rentalin_guest_token")?.value;

  const { data: booking } = await admin
    .from("bookings")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json(
      { ok: false, error: "Booking tidak ditemukan." },
      { status: 404 }
    );
  }

  const ownsBooking =
    (user && booking.user_id === user.id) ||
    (guestToken && booking.guest_token === guestToken);
  if (!ownsBooking) {
    return NextResponse.json(
      { ok: false, error: "Tidak memiliki akses ke tiket ini." },
      { status: 403 }
    );
  }

  if (booking.status !== "checked_in") {
    return NextResponse.json(
      {
        ok: false,
        error: "Perpanjang waktu hanya tersedia setelah check-in di kasir.",
      },
      { status: 409 }
    );
  }

  const range = parsePgRange(booking.during as string | null);
  if (!range) {
    return NextResponse.json(
      { ok: false, error: "Rentang waktu booking tidak valid." },
      { status: 400 }
    );
  }

  const oldEndMs = Date.parse(range.end_at);
  const newEndMs = oldEndMs + extraMs;
  const hours = getOperatingHoursForMs(oldEndMs);
  const endWib = getWibParts(newEndMs);
  const startWib = getWibParts(Date.parse(range.start_at));
  const crossedMidnight = endWib.dateKey !== startWib.dateKey;
  const endMinNorm = crossedMidnight ? endWib.minutesOfDay + 1440 : endWib.minutesOfDay;

  if (endMinNorm > hours.closeMin) {
    return NextResponse.json(
      {
        ok: false,
        error: `Tidak bisa melewati jam tutup (${hours.closeLabel} WIB).`,
      },
      { status: 409 }
    );
  }

  const { data: station } = await admin
    .from("stations")
    .select("price_per_hour")
    .eq("id", booking.station_id)
    .single();

  const extraAmount = Math.round(
    (Number(station?.price_per_hour ?? 10000) / 60) * parsed.data.extraMinutes
  );

  const newEndIso = new Date(newEndMs).toISOString();
  const { error: updateErr } = await admin
    .from("bookings")
    .update({
      during: `[${range.start_at},${newEndIso})`,
      amount_idr: Number(booking.amount_idr ?? 0) + extraAmount,
    })
    .eq("id", booking.id);

  if (updateErr) {
    const isConflict = updateErr.code === "23P01";
    return NextResponse.json(
      {
        ok: false,
        error: isConflict
          ? "Slot waktu berikutnya sudah dipesan orang lain."
          : updateErr.message,
      },
      { status: 409 }
    );
  }

  // Also extend active session if present
  await admin
    .from("sessions")
    .update({ ends_at: newEndIso })
    .eq("station_id", booking.station_id)
    .is("closed_at", null);

  return NextResponse.json({
    ok: true,
    newEndAt: newEndIso,
    extraAmount,
  });
}

