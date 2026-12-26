import { NextResponse, type NextRequest } from "next/server";
import { requireAdminSession } from "@/lib/admin/auth";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function GET(request: NextRequest) {
  const auth = await requireAdminSession(["owner", "kasir", "dapur"]);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }
  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ ok: false, error: "Database belum tersedia." }, { status: 500 });
  }

  const scope = request.nextUrl.searchParams.get("scope") ?? "dashboard";
  const todayJkt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  const [{ data: stations }, { data: bookings }, { data: foodOrders }, { data: games }] =
    await Promise.all([
      admin.from("stations").select("*").order("name"),
      admin.from("bookings").select("*").order("created_at", { ascending: false }).limit(100),
      admin.from("food_orders").select("*").order("created_at", { ascending: false }).limit(100),
      admin.from("games").select("*").order("title"),
    ]);

  const stationList = stations ?? [];
  const bookingList = bookings ?? [];
  const foodList = foodOrders ?? [];

  const todayBookings = bookingList.filter((b) =>
    String(b.start_at ?? b.created_at ?? "").startsWith(todayJkt)
  );
  const psRevenueToday = todayBookings
    .filter((b) => b.payment_status === "paid")
    .reduce((s, b) => s + (Number(b.total_price_idr ?? b.price_idr) || 0), 0);
  const foodRevenueToday = foodList
    .filter((f) => String(f.created_at ?? "").startsWith(todayJkt) && f.payment_status === "paid")
    .reduce((s, f) => s + (Number(f.total_idr) || 0), 0);

  let auditLogs: unknown[] = [];
  if (scope === "logs" && auth.session.role === "owner") {
    const { data } = await admin
      .from("admin_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    auditLogs = data ?? [];
  }

  return NextResponse.json({
    ok: true,
    role: auth.session.role,
    displayName: auth.session.displayName,
    stats: {
      totalStations: stationList.length,
      occupiedStations: bookingList.filter((b) => b.status === "checked_in").length,
      todayBookingsCount: todayBookings.length,
      activeFoodCount: foodList.filter((f) => f.status !== "sampai" && f.status !== "cancelled").length,
      psRevenueToday,
      foodRevenueToday,
    },
    stations: stationList,
    bookings: bookingList,
    foodOrders: foodList,
    games: games ?? [],
    auditLogs,
  });
}
