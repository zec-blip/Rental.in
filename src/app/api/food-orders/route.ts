import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { FOOD_MENU } from "@/data/foodMenu";
import { generateShortCode } from "@/lib/domain/codes";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const CreateFoodOrderSchema = z.object({
  bookingCode: z.string().trim().max(12).optional().nullable(),
  stationId: z.string().uuid().optional().nullable(),
  customerName: z.string().trim().min(2, "Nama pemesan minimal 2 karakter.").max(40),
  customerPhone: z.string().trim().max(24).optional(),
  note: z.string().trim().max(200).optional(),
  items: z
    .array(
      z.object({
        id: z.string(),
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Pilih minimal 1 makanan atau minuman."),
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, orders: [] });
  }

  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json({ ok: true, orders: [] });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  const guestToken = cookieStore.get("rentalin_guest_token")?.value;

  if (!user && !guestToken) {
    return NextResponse.json({ ok: true, orders: [] });
  }

  let query = admin
    .from("food_orders")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(20);

  if (user && guestToken) {
    query = query.or(`user_id.eq.${user.id},guest_token.eq.${guestToken}`);
  } else if (user) {
    query = query.eq("user_id", user.id);
  } else if (guestToken) {
    query = query.eq("guest_token", guestToken);
  }

  const { data } = await query;
  return NextResponse.json({ ok: true, orders: data ?? [] });
}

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
  const parsed = CreateFoodOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Pesanan tidak valid." },
      { status: 400 }
    );
  }

  const menuById = new Map(FOOD_MENU.map((m) => [m.id, m]));
  const normalizedItems: { id: string; name: string; price: number; qty: number }[] = [];
  let totalIdr = 0;

  for (const item of parsed.data.items) {
    const found = menuById.get(item.id);
    if (!found) {
      return NextResponse.json(
        { ok: false, error: "Item menu tidak ditemukan." },
        { status: 400 }
      );
    }
    normalizedItems.push({
      id: found.id,
      name: found.name,
      price: found.price,
      qty: item.qty,
    });
    totalIdr += found.price * item.qty;
  }

  let bookingId: string | null = null;
  let stationId: string | null = parsed.data.stationId ?? null;
  if (parsed.data.bookingCode) {
    const { data: b } = await admin
      .from("bookings")
      .select("id, station_id")
      .eq("code", parsed.data.bookingCode.toUpperCase())
      .maybeSingle();
    if (b) {
      bookingId = String(b.id);
      stationId = String(b.station_id);
    }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  let guestToken = cookieStore.get("rentalin_guest_token")?.value;
  const shouldSetCookie = !user && !guestToken;
  if (!guestToken && !user) {
    guestToken = crypto.randomUUID();
  }

  const orderCode = `FD-${generateShortCode(5)}`;
  const { data: inserted, error } = await admin
    .from("food_orders")
    .insert({
      code: orderCode,
      booking_id: bookingId,
      station_id: stationId,
      user_id: user?.id ?? null,
      guest_token: guestToken ?? null,
      customer_name: parsed.data.customerName,
      customer_phone: parsed.data.customerPhone ?? null,
      items: normalizedItems,
      total_idr: totalIdr,
      note: parsed.data.note ?? null,
      status: "pending",
    })
    .select("*")
    .single();

  if (error || !inserted) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? "Gagal menyimpan pesanan makanan." },
      { status: 400 }
    );
  }

  const response = NextResponse.json({ ok: true, order: inserted });
  if (shouldSetCookie && guestToken) {
    response.cookies.set("rentalin_guest_token", guestToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}

