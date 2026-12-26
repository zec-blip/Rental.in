import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { FOOD_MENU, FOOD_SHOPS } from "@/data/foodMenu";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const PAYMENT_METHODS = [
  { id: "qris", label: "QRIS", group: "QRIS" },
  { id: "gopay", label: "GoPay", group: "E-Wallet" },
  { id: "ovo", label: "OVO", group: "E-Wallet" },
  { id: "dana", label: "DANA", group: "E-Wallet" },
  { id: "shopeepay", label: "ShopeePay", group: "E-Wallet" },
  { id: "linkaja", label: "LinkAja", group: "E-Wallet" },
  { id: "va_bca", label: "BCA", group: "Virtual Account" },
  { id: "va_bri", label: "BRI", group: "Virtual Account" },
  { id: "va_bni", label: "BNI", group: "Virtual Account" },
  { id: "va_mandiri", label: "Mandiri", group: "Virtual Account" },
  { id: "va_bsi", label: "BSI", group: "Virtual Account" },
  { id: "tunai_kasir", label: "Tunai di kasir", group: "Tunai" },
] as const;

const PAYMENT_IDS = PAYMENT_METHODS.map((p) => p.id) as [string, ...string[]];
const SHOP_STATUSES = ["diterima", "disiapkan", "diantar", "sampai"] as const;

const CreateFoodOrderSchema = z.object({
  bookingCode: z.string().trim().min(3, "Masukkan kode booking PS aktif.").max(32),
  paymentMethod: z.enum(PAYMENT_IDS).default("qris"),
  shopNotes: z.record(z.string(), z.string().trim().max(200)).optional(),
  itemNotes: z.record(z.string(), z.string().trim().max(160)).optional(),
  customerName: z.string().trim().min(2).max(40).optional(),
  customerPhone: z.string().trim().max(24).optional(),
  items: z
    .array(
      z.object({
        id: z.string(),
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(1, "Pilih minimal 1 makanan atau minuman."),
});

const PatchStatusSchema = z.object({
  orderId: z.string().trim().min(3),
  shopId: z.string().trim().min(2),
  status: z.enum(SHOP_STATUSES),
});

export interface ShopOrderRecord {
  shopId: string;
  shopName: string;
  eta: string;
  note: string | null;
  subtotalIdr: number;
  status: (typeof SHOP_STATUSES)[number];
  updatedAt: string;
  items: { id: string; name: string; price: number; qty: number; note: string | null }[];
}

function generateOrderId(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.randomBytes(4);
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `TF-${yy}${mm}${dd}-${suffix}`;
}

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
    .limit(30);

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
      { ok: false, demoMode: true, error: "Database belum terhubung." },
      { status: 501 }
    );
  }

  const supabase = await getSupabaseServerClient();
  const admin = getSupabaseAdminClient();
  if (!supabase || !admin) {
    return NextResponse.json(
      { ok: false, error: "Layanan pesanan sedang tidak tersedia. Coba beberapa saat lagi." },
      { status: 500 }
    );
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateFoodOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Data pesanan belum lengkap." },
      { status: 400 }
    );
  }

  // Server-side active booking validation
  const bookingCode = parsed.data.bookingCode.trim().toUpperCase();
  const { data: booking } = await admin
    .from("bookings")
    .select("id, code, station_id, status, customer_name, customer_phone")
    .eq("code", bookingCode)
    .maybeSingle();

  if (!booking) {
    return NextResponse.json(
      { ok: false, error: `Kode booking ${bookingCode} tidak ditemukan. Periksa kembali kode Anda.` },
      { status: 400 }
    );
  }

  const inactiveStatuses = new Set(["cancelled", "completed", "expired", "no_show"]);
  if (inactiveStatuses.has(String(booking.status))) {
    return NextResponse.json(
      { ok: false, error: `Booking ${bookingCode} sudah selesai atau dibatalkan.` },
      { status: 400 }
    );
  }

  if (!booking.station_id) {
    return NextResponse.json(
      { ok: false, error: "Booking belum terhubung dengan unit PS." },
      { status: 400 }
    );
  }

  // Server-side price recalculation & multi-warung grouping
  const menuById = new Map(FOOD_MENU.map((m) => [m.id, m]));
  const shopById = new Map(FOOD_SHOPS.map((s) => [s.id, s]));
  const grouped = new Map<string, ShopOrderRecord>();
  const flatItems: { id: string; shopId: string; name: string; price: number; qty: number }[] = [];
  let totalIdr = 0;
  const nowIso = new Date().toISOString();

  for (const item of parsed.data.items) {
    const found = menuById.get(item.id);
    if (!found) {
      return NextResponse.json(
        { ok: false, error: "Ada menu yang sudah tidak tersedia." },
        { status: 400 }
      );
    }
    const shop = shopById.get(found.shopId);
    const shopName = shop?.name ?? found.shopId;
    const lineTotal = found.price * item.qty;
    totalIdr += lineTotal;
    const itemNote = parsed.data.itemNotes?.[found.id]?.trim() || null;

    flatItems.push({
      id: found.id,
      shopId: found.shopId,
      name: found.name,
      price: found.price,
      qty: item.qty,
    });

    const existing = grouped.get(found.shopId);
    if (existing) {
      existing.items.push({ id: found.id, name: found.name, price: found.price, qty: item.qty, note: itemNote });
      existing.subtotalIdr += lineTotal;
    } else {
      grouped.set(found.shopId, {
        shopId: found.shopId,
        shopName,
        eta: shop?.eta ?? "10–15 mnt",
        note: parsed.data.shopNotes?.[found.shopId]?.trim() || null,
        subtotalIdr: lineTotal,
        status: "diterima",
        updatedAt: nowIso,
        items: [{ id: found.id, name: found.name, price: found.price, qty: item.qty, note: itemNote }],
      });
    }
  }

  const payMeta = PAYMENT_METHODS.find((p) => p.id === parsed.data.paymentMethod) ?? PAYMENT_METHODS[0];
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cookieStore = await cookies();
  let guestToken = cookieStore.get("rentalin_guest_token")?.value;
  const shouldSetCookie = !user && !guestToken;
  if (!guestToken && !user) {
    guestToken = crypto.randomUUID();
  }

  const orderId = generateOrderId();
  const shopOrders = Array.from(grouped.values());
  const combinedNote =
    [
      `Booking: ${bookingCode}`,
      `Bayar: ${payMeta.label}`,
      ...shopOrders.map((s) => (s.note ? `${s.shopName}: ${s.note}` : "")),
    ]
      .filter(Boolean)
      .join(" | ") || null;

  const fullPayload = {
    code: orderId,
    order_id: orderId,
    booking_id: String(booking.id),
    booking_code: bookingCode,
    station_id: String(booking.station_id),
    user_id: user?.id ?? null,
    guest_token: guestToken ?? null,
    customer_name: parsed.data.customerName ?? String(booking.customer_name || "Pemain Meja"),
    customer_phone: parsed.data.customerPhone ?? (booking.customer_phone ? String(booking.customer_phone) : null),
    items: flatItems,
    shop_orders: shopOrders,
    total_idr: totalIdr,
    payment_method: payMeta.id,
    payment_group: payMeta.group,
    payment_status: "unpaid",
    note: combinedNote,
    status: "diterima",
  };

  let { data: inserted, error } = await admin
    .from("food_orders")
    .insert(fullPayload)
    .select("*")
    .single();

  // Graceful fallback if PostgREST schema cache hasn't reloaded 0010_talfood_v2.sql yet
  if (error && (error.code === "PGRST204" || /schema cache|column .* of 'food_orders'/i.test(error.message))) {
    const corePayload = {
      code: orderId,
      booking_id: String(booking.id),
      station_id: String(booking.station_id),
      user_id: user?.id ?? null,
      guest_token: guestToken ?? null,
      customer_name: parsed.data.customerName ?? String(booking.customer_name || "Pemain Meja"),
      customer_phone: parsed.data.customerPhone ?? (booking.customer_phone ? String(booking.customer_phone) : null),
      items: flatItems,
      total_idr: totalIdr,
      note: combinedNote,
      status: "pending",
    };
    const retry = await admin.from("food_orders").insert(corePayload).select("*").single();
    inserted = retry.data;
    error = retry.error;
  }

  if (error || !inserted) {
    return NextResponse.json(
      { ok: false, error: "Pesanan belum berhasil disimpan. Silakan coba geser ulang beberapa saat lagi." },
      { status: 400 }
    );
  }

  const response = NextResponse.json({
    ok: true,
    order: {
      ...inserted,
      order_id: orderId,
      booking_code: bookingCode,
      payment_method: payMeta.id,
      payment_group: payMeta.group,
      payment_status: "unpaid",
      shop_orders: shopOrders,
    },
    paymentLabel: payMeta.label,
  });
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

export async function PATCH(request: NextRequest) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      { ok: false, error: "Panel Mode Admin (demo) hanya aktif saat development." },
      { status: 403 }
    );
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: true, demoMode: true });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Layanan belum tersedia." }, { status: 500 });
  }

  const body = await request.json().catch(() => null);
  const parsed = PatchStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Status tidak valid." }, { status: 400 });
  }

  const { data: existing } = await admin
    .from("food_orders")
    .select("id, shop_orders")
    .eq("code", parsed.data.orderId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ ok: false, error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const list = Array.isArray(existing.shop_orders) ? (existing.shop_orders as ShopOrderRecord[]) : [];
  const updated = list.map((s) =>
    s.shopId === parsed.data.shopId
      ? { ...s, status: parsed.data.status, updatedAt: new Date().toISOString() }
      : s
  );

  const { error } = await admin
    .from("food_orders")
    .update({ shop_orders: updated, status: parsed.data.status })
    .eq("id", existing.id);

  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal memperbarui status." }, { status: 400 });
  }
  return NextResponse.json({ ok: true, shopOrders: updated });
}
