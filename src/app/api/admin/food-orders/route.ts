import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { logAdminAction, requireAdminSession } from "@/lib/admin/auth";
import { normalizeFoodStatus, toDbFoodStatus } from "@/lib/admin/normalize";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

const ORDER_FLOW = ["diterima", "disiapkan", "diantar", "sampai"] as const;

const UpdateFoodStatusSchema = z.object({
  orderId: z.string().min(2),
  shopId: z.string().min(1).optional(),
  status: z.enum([...ORDER_FLOW, "cancelled"]),
  reason: z.string().trim().max(200).optional(),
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
  const parsed = UpdateFoodStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Data status tidak valid." }, { status: 400 });
  }

  if (parsed.data.status === "cancelled" && !parsed.data.reason) {
    return NextResponse.json(
      { ok: false, error: "Pembatalan wajib menyertakan alasan." },
      { status: 400 }
    );
  }

  const { data: order } = await admin
    .from("food_orders")
    .select("*")
    .eq("code", parsed.data.orderId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { ok: false, error: "Pesanan makanan tidak ditemukan." },
      { status: 404 }
    );
  }

  const hasShopOrdersCol = Array.isArray(order.shop_orders) && order.shop_orders.length > 0;

  if (hasShopOrdersCol && parsed.data.shopId) {
    const list = order.shop_orders as { shopId: string; status: string; updatedAt?: string }[];
    const current = list.find((s) => s.shopId === parsed.data.shopId);
    if (parsed.data.status !== "cancelled" && current) {
      const curNorm = normalizeFoodStatus(current.status);
      const curIdx = ORDER_FLOW.indexOf(curNorm as (typeof ORDER_FLOW)[number]);
      const nextIdx = ORDER_FLOW.indexOf(parsed.data.status);
      if (curIdx >= 0 && nextIdx !== curIdx + 1) {
        return NextResponse.json(
          { ok: false, error: "Status pesanan hanya boleh maju berurutan." },
          { status: 400 }
        );
      }
    }

    const updated = list.map((s) =>
      s.shopId === parsed.data.shopId
        ? { ...s, status: parsed.data.status, updatedAt: new Date().toISOString() }
        : s
    );

    const dbStatus = toDbFoodStatus(parsed.data.status);
    const { error } = await admin
      .from("food_orders")
      .update({ shop_orders: updated, status: dbStatus })
      .eq("id", order.id);

    if (error) {
      return NextResponse.json(
        { ok: false, error: `Gagal memperbarui status (${error.code}): ${error.message}` },
        { status: 400 }
      );
    }
  } else {
    // Fallback schema without shop_orders column: validate order-level sequential status
    const curNorm = normalizeFoodStatus(order.status);
    if (parsed.data.status !== "cancelled") {
      const curIdx = ORDER_FLOW.indexOf(curNorm as (typeof ORDER_FLOW)[number]);
      const nextIdx = ORDER_FLOW.indexOf(parsed.data.status);
      if (curIdx >= 0 && nextIdx < curIdx) {
        return NextResponse.json(
          { ok: false, error: "Status pesanan hanya boleh maju berurutan." },
          { status: 400 }
        );
      }
    }

    const dbStatus = toDbFoodStatus(parsed.data.status);
    const { error } = await admin
      .from("food_orders")
      .update({ status: dbStatus })
      .eq("id", order.id);

    if (error) {
      return NextResponse.json(
        { ok: false, error: `Gagal memperbarui status (${error.code}): ${error.message}` },
        { status: 400 }
      );
    }
  }

  await logAdminAction(auth.session, "FOOD_STATUS", "food_orders", parsed.data.orderId, {
    shopId: parsed.data.shopId ?? null,
    status: parsed.data.status,
    reason: parsed.data.reason ?? null,
  });

  return NextResponse.json({ ok: true });
}
