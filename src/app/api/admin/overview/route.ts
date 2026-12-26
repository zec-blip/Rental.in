import { NextResponse, type NextRequest } from "next/server";
import { maskPhoneNumber, requireAdminSession } from "@/lib/admin/auth";
import {
  SHOP_NAME_MAP,
  extractBookingCodeFromNote,
  extractPaymentFromNote,
  getDateJkt,
  getTodayJkt,
  naturalCompareNames,
  normalizeFoodStatus,
  parseDuring,
} from "@/lib/admin/normalize";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

interface RawFoodItem {
  id?: string;
  name?: string;
  qty?: number;
  price?: number;
  shopId?: string;
  shopName?: string;
}

interface RawShopOrder {
  shopId: string;
  shopName: string;
  status: string;
  eta?: string;
  note?: string;
  items?: RawFoodItem[];
  subtotal?: number;
}

export async function GET(request: NextRequest) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Database belum tersedia." }, { status: 500 });
  }

  const scope = request.nextUrl.searchParams.get("scope") ?? "dashboard";
  const now = new Date();
  const todayJkt = getTodayJkt(now);

  const [{ data: stations }, { data: bookings }, { data: foodOrders }, { data: games }, { data: staffReqs }] =
    await Promise.all([
      admin.from("stations").select("*"),
      admin.from("bookings").select("*").order("created_at", { ascending: false }).limit(200),
      admin.from("food_orders").select("*").order("created_at", { ascending: false }).limit(100),
      admin.from("games").select("*").order("title"),
      admin.from("staff_requests").select("*").order("created_at", { ascending: false }).limit(50),
    ]);

  const stationList = (stations ?? []).slice().sort((a, b) =>
    naturalCompareNames(String(a.name ?? ""), String(b.name ?? ""))
  );
  const stationMap = new Map<string, string>();
  for (const s of stationList) {
    stationMap.set(String(s.id), String(s.name ?? "Meja"));
  }

  const isDemo = auth.session.role === "demo";

  const bookingList = (bookings ?? []).map((b) => {
    const range = parseDuring(b.during);
    const startAt = range?.startIso ?? (typeof b.start_at === "string" ? b.start_at : "");
    const endAt = range?.endIso ?? (typeof b.end_at === "string" ? b.end_at : "");
    const amountIdr = Number(b.amount_idr ?? b.total_price_idr ?? b.price_idr) || 0;
    return {
      ...b,
      customer_phone: isDemo ? maskPhoneNumber(b.customer_phone as string | null) : b.customer_phone,
      start_at: startAt,
      end_at: endAt,
      start_ms: range?.startMs ?? (startAt ? Date.parse(startAt) : 0),
      end_ms: range?.endMs ?? (endAt ? Date.parse(endAt) : 0),
      amount_idr: amountIdr,
      station_name: stationMap.get(String(b.station_id ?? "")) ?? "Meja",
    };
  });

  // Booking Hari Ini based on Asia/Jakarta schedule date (start_at), not UTC created_at
  const todayBookings = bookingList.filter((b) => {
    const dateKey = getDateJkt(b.start_at || b.created_at);
    return dateKey === todayJkt && b.status !== "cancelled";
  });

  const nowMs = now.getTime();
  const activePlayingCount = bookingList.filter(
    (b) => b.status === "checked_in" && b.end_ms > nowMs
  ).length;

  const psRevenueCashierToday = todayBookings
    .filter((b) => {
      if (b.payment_status !== "paid") return false;
      const p = b.payment_payload as { confirmed_by?: string; mode?: string } | null;
      return b.payment_provider !== "demo_auto" && p?.mode !== "demo_auto" && p?.confirmed_by !== "otomatis (demo)";
    })
    .reduce((s, b) => s + b.amount_idr, 0);

  const psRevenueDemoToday = todayBookings
    .filter((b) => {
      if (b.payment_status !== "paid") return false;
      const p = b.payment_payload as { confirmed_by?: string; mode?: string } | null;
      return b.payment_provider === "demo_auto" || p?.mode === "demo_auto" || p?.confirmed_by === "otomatis (demo)";
    })
    .reduce((s, b) => s + b.amount_idr, 0);

  const psRevenueToday = psRevenueCashierToday + psRevenueDemoToday;

  // Normalize food orders so legacy 'pending' & missing shop_orders appear cleanly
  const normalizedFood = (foodOrders ?? []).map((f) => {
    const rawItems = Array.isArray(f.items) ? (f.items as RawFoodItem[]) : [];
    const normStatus = normalizeFoodStatus(f.status);
    const bookingCode =
      (typeof f.booking_code === "string" && f.booking_code) ||
      extractBookingCodeFromNote(f.note) ||
      null;
    const paymentLabel =
      (typeof f.payment_method === "string" && f.payment_method) ||
      extractPaymentFromNote(f.note) ||
      "Tunai di kasir";
    const stationName = stationMap.get(String(f.station_id ?? "")) ?? "Meja";

    let shopOrders: RawShopOrder[] = [];
    if (Array.isArray(f.shop_orders) && f.shop_orders.length > 0) {
      shopOrders = (f.shop_orders as RawShopOrder[]).map((s) => ({
        ...s,
        status: normalizeFoodStatus(s.status),
        shopName: s.shopName || SHOP_NAME_MAP[s.shopId] || "Tal.Food",
      }));
    } else {
      // Group items by shopId when DB doesn't have shop_orders column
      const grouped = new Map<string, RawFoodItem[]>();
      for (const it of rawItems) {
        const sid = String(it.shopId ?? "official-rentalin");
        const arr = grouped.get(sid) ?? [];
        arr.push(it);
        grouped.set(sid, arr);
      }
      if (grouped.size === 0) {
        shopOrders = [
          {
            shopId: "official-rentalin",
            shopName: "Tal.Food",
            status: normStatus,
            items: [],
            subtotal: Number(f.total_idr) || 0,
          },
        ];
      } else {
        for (const [shopId, items] of grouped.entries()) {
          const subtotal = items.reduce(
            (sum, it) => sum + (Number(it.price) || 0) * (Number(it.qty) || 1),
            0
          );
          shopOrders.push({
            shopId,
            shopName: items[0]?.shopName || SHOP_NAME_MAP[shopId] || shopId,
            status: normStatus,
            items,
            subtotal,
          });
        }
      }
    }

    return {
      ...f,
      customer_phone: isDemo ? maskPhoneNumber(f.customer_phone as string | null) : f.customer_phone,
      status: normStatus,
      booking_code: bookingCode,
      payment_label: paymentLabel,
      payment_status: String(f.payment_status ?? "unpaid"),
      station_name: stationName,
      shop_orders: shopOrders,
      total_idr: Number(f.total_idr) || 0,
    };
  });

  const activeFoodCount = normalizedFood.filter(
    (f) => f.status !== "sampai" && f.status !== "cancelled"
  ).length;

  const foodRevenueToday = normalizedFood
    .filter((f) => getDateJkt(f.created_at) === todayJkt && f.payment_status === "paid")
    .reduce((s, f) => s + f.total_idr, 0);

  let auditLogs: unknown[] = [];
  if (scope === "logs") {
    const { data } = await admin
      .from("admin_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    auditLogs = data ?? [];
  }

  const staffRequests = (staffReqs ?? []).map((r) => ({
    ...r,
    station_name: stationMap.get(String(r.station_id ?? "")) ?? "Meja",
  }));

  return NextResponse.json({
    ok: true,
    serverNow: now.toISOString(),
    todayJkt,
    role: auth.session.role,
    displayName: auth.session.displayName,
    stats: {
      totalStations: stationList.length,
      occupiedStations: activePlayingCount,
      todayBookingsCount: todayBookings.length,
      activeFoodCount,
      psRevenueToday,
      psRevenueCashierToday,
      psRevenueDemoToday,
      foodRevenueToday,
    },
    stations: stationList,
    bookings: bookingList,
    foodOrders: normalizedFood,
    staffRequests,
    games: games ?? [],
    auditLogs,
  });
}
