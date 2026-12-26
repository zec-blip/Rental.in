"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell, type AdminSection } from "@/components/admin/AdminShell";
import { formatRupiah } from "@/lib/domain/codes";

type Role = "owner" | "kasir" | "dapur";

interface AdminBooking {
  id: string;
  code: string;
  station_id: string;
  customer_name: string;
  customer_phone?: string;
  start_at: string;
  end_at: string;
  status: string;
  payment_status: string;
  total_price_idr?: number;
  price_idr?: number;
}

interface AdminStation {
  id: string;
  name: string;
  zone?: string;
  platform?: string;
}

interface AdminFoodOrder {
  id: string;
  code: string;
  booking_code?: string;
  station_id?: string;
  total_idr: number;
  status: string;
  payment_status?: string;
  created_at: string;
  shop_orders?: { shopId: string; shopName: string; status: string; eta?: string; note?: string; items?: { name: string; qty: number }[] }[];
}

interface AdminAuditLog {
  id: string;
  actor_role: string;
  action: string;
  entity: string;
  entity_id?: string;
  created_at: string;
}

const FOOD_FLOW = ["diterima", "disiapkan", "diantar", "sampai"] as const;

export default function InternalAdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [section, setSection] = useState<AdminSection>("dashboard");

  // Login form
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Overview data
  const [stats, setStats] = useState({
    totalStations: 0,
    occupiedStations: 0,
    todayBookingsCount: 0,
    activeFoodCount: 0,
    psRevenueToday: 0,
    foodRevenueToday: 0,
  });
  const [stations, setStations] = useState<AdminStation[]>([]);
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [foodOrders, setFoodOrders] = useState<AdminFoodOrder[]>([]);
  const [games, setGames] = useState<{ id: string; title: string; genre?: string }[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [bookingQuery, setBookingQuery] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Scan state
  const [scanInput, setScanInput] = useState("");
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
    unpaid?: boolean;
    bookingId?: string;
    bookingCode?: string;
    customerName?: string;
    stationName?: string;
  } | null>(null);

  const loadData = useCallback(async (scope = "dashboard") => {
    const res = await fetch(`/api/admin/overview?scope=${scope}`, { cache: "no-store" });
    if (res.status === 401) {
      setRole(null);
      return;
    }
    if (!res.ok) return;
    const json = await res.json();
    setRole(json.role);
    setDisplayName(json.displayName ?? json.role);
    setStats(json.stats);
    setStations(json.stations ?? []);
    setBookings(json.bookings ?? []);
    setFoodOrders(json.foodOrders ?? []);
    setGames(json.games ?? []);
    if (scope === "logs") setAuditLogs(json.auditLogs ?? []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        if (!cancelled && res.ok) {
          const json = await res.json();
          setRole(json.session?.role ?? null);
          setDisplayName(json.session?.displayName ?? "");
          await loadData("dashboard");
        }
      } finally {
        if (!cancelled) setAuthChecked(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          password,
          totpCode: totpCode.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        if (json.mfaRequired) setMfaRequired(true);
        setLoginError(json.error ?? "Login gagal.");
        return;
      }
      setRole(json.role);
      setDisplayName(json.displayName ?? json.role);
      setPassword("");
      setTotpCode("");
      await loadData("dashboard");
    } catch {
      setLoginError("Login gagal.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setRole(null);
    setSection("dashboard");
  };

  const handleBookingAction = async (
    bookingId: string,
    action: "mark_paid" | "checkin" | "complete" | "cancel" | "extend",
    extra?: { reason?: string; extraMinutes?: number }
  ) => {
    setActionMsg(null);
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, action, ...extra }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      setActionMsg(json.error ?? "Aksi gagal.");
      return;
    }
    setActionMsg("Berhasil diperbarui.");
    await loadData(section === "log" ? "logs" : "dashboard");
  };

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    const res = await fetch("/api/admin/scan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: scanInput.trim() }),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.ok) {
      setScanResult({
        ok: true,
        message: json.message ?? "Check-in berhasil",
        bookingCode: json.booking?.code ?? json.orderId,
        customerName: json.booking?.customerName,
        stationName: json.booking?.stationName,
      });
      setScanInput("");
      await loadData("dashboard");
    } else {
      setScanResult({
        ok: false,
        message: json.error ?? "QR tidak valid.",
        unpaid: Boolean(json.unpaid),
        bookingId: json.bookingId,
        bookingCode: json.bookingCode,
        customerName: json.customerName,
      });
    }
  };

  const handleFoodStatus = async (orderId: string, shopId: string, status: string, reason?: string) => {
    setActionMsg(null);
    const res = await fetch("/api/admin/food-orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, shopId, status, reason }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.ok) {
      setActionMsg(json.error ?? "Gagal mengubah status pesanan.");
      return;
    }
    await loadData("dashboard");
  };

  const exportCsv = () => {
    const rows = [
      ["Tipe", "Kode", "Nama", "Status", "Bayar", "Total IDR"],
      ...bookings.map((b) => [
        "PS",
        b.code,
        b.customer_name,
        b.status,
        b.payment_status,
        String(b.total_price_idr ?? b.price_idr ?? 0),
      ]),
      ...foodOrders.map((f) => [
        "Tal.Food",
        f.code,
        f.booking_code ?? "",
        f.status,
        f.payment_status ?? "unpaid",
        String(f.total_idr),
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-rentalin.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0B0F17] text-sm text-slate-400">
        Memeriksa sesi...
      </div>
    );
  }

  if (!role) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#0B0F17] p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm space-y-4 rounded-2xl border border-[#232A38] bg-[#121722] p-6"
        >
          <div>
            <h1 className="font-display text-2xl font-extrabold text-white">
              Rental.in <span className="text-[#FFD60A]">Admin</span>
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Masuk dengan akun staf terverifikasi &amp; 2FA.
            </p>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-300">Email / Username Staf</label>
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#232A38] bg-[#0B0F17] px-3 py-2 text-sm text-white outline-none focus:border-[#38BDF8]"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-300">Password</label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#232A38] bg-[#0B0F17] px-3 py-2 text-sm text-white outline-none focus:border-[#38BDF8]"
            />
          </div>
          {mfaRequired && (
            <div>
              <label className="text-xs font-bold text-[#FFD60A]">Kode 2FA (6 digit)</label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                className="mt-1 w-full rounded-lg border border-[#FFD60A]/50 bg-[#0B0F17] px-3 py-2 font-mono text-sm text-white outline-none"
              />
            </div>
          )}
          {loginError && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300">
              {loginError}
            </p>
          )}
          <button
            type="submit"
            disabled={loginLoading}
            className="w-full cursor-pointer rounded-lg bg-[#38BDF8] py-2.5 text-sm font-extrabold text-[#0B0F17] disabled:opacity-60"
          >
            {loginLoading ? "Memverifikasi..." : "Masuk Admin"}
          </button>
        </form>
      </div>
    );
  }

  const filteredBookings = bookings.filter((b) => {
    const q = bookingQuery.trim().toLowerCase();
    const okQ =
      !q ||
      b.code.toLowerCase().includes(q) ||
      String(b.customer_name ?? "").toLowerCase().includes(q) ||
      String(b.customer_phone ?? "").toLowerCase().includes(q);
    const okS = bookingStatusFilter === "all" || b.status === bookingStatusFilter;
    return okQ && okS;
  });

  return (
    <AdminShell
      role={role}
      displayName={displayName}
      active={section}
      onSelect={(s) => {
        setSection(s);
        setActionMsg(null);
        void loadData(s === "log" ? "logs" : "dashboard");
      }}
      onLogout={handleLogout}
    >
      {actionMsg && (
        <div className="mb-4 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 py-2 text-xs font-bold text-[#CFE8FF]">
          {actionMsg}
        </div>
      )}

      {/* Full-screen Scan Result Overlay */}
      {scanResult && (
        <div
          className={`fixed inset-0 z-[200] flex flex-col items-center justify-center p-6 text-center ${
            scanResult.ok ? "bg-emerald-950/95" : "bg-rose-950/95"
          }`}
        >
          <h2 className="font-display text-3xl font-extrabold text-white">
            {scanResult.ok ? "✓ Check-in Berhasil" : "✕ Gagal Check-in"}
          </h2>
          <p className="mt-2 max-w-md text-sm text-white/90">{scanResult.message}</p>
          {scanResult.customerName && (
            <p className="mt-4 font-mono text-sm font-bold text-[#FFD60A]">
              {scanResult.bookingCode} · {scanResult.customerName}
              {scanResult.stationName ? ` · ${scanResult.stationName}` : ""}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {scanResult.unpaid && scanResult.bookingId && (
              <button
                type="button"
                onClick={async () => {
                  await handleBookingAction(scanResult.bookingId!, "mark_paid");
                  setScanResult(null);
                }}
                className="cursor-pointer rounded-full bg-[#FFD60A] px-6 py-2.5 text-xs font-extrabold text-[#0B0F17]"
              >
                Terima Pembayaran
              </button>
            )}
            <button
              type="button"
              onClick={() => setScanResult(null)}
              className="cursor-pointer rounded-full bg-white px-6 py-2.5 text-xs font-extrabold text-[#0B0F17]"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* 1. DASHBOARD */}
      {section === "dashboard" && (
        <div className="space-y-6">
          <h1 className="font-display text-2xl font-extrabold">Dashboard Operasional</h1>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-xl border border-[#232A38] bg-[#121722] p-4">
              <p className="text-[11px] font-bold text-slate-400">Meja Terpakai</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-[#38BDF8]">
                {stats.occupiedStations}/{stats.totalStations}
              </p>
            </div>
            <div className="rounded-xl border border-[#232A38] bg-[#121722] p-4">
              <p className="text-[11px] font-bold text-slate-400">Booking Hari Ini</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-white">
                {stats.todayBookingsCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#232A38] bg-[#121722] p-4">
              <p className="text-[11px] font-bold text-slate-400">Tal.Food Aktif</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-[#FFD60A]">
                {stats.activeFoodCount}
              </p>
            </div>
            <div className="rounded-xl border border-[#232A38] bg-[#121722] p-4">
              <p className="text-[11px] font-bold text-slate-400">Omzet Hari Ini (PS + Food)</p>
              <p className="mt-1 font-mono text-sm font-extrabold text-emerald-400">
                PS: {formatRupiah(stats.psRevenueToday)}
              </p>
              <p className="font-mono text-sm font-extrabold text-[#FFD60A]">
                Food: {formatRupiah(stats.foodRevenueToday)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-[#232A38] bg-[#121722] p-4">
            <h2 className="mb-3 text-sm font-extrabold text-white">Perlu Tindakan</h2>
            <div className="divide-y divide-white/10 text-xs">
              {bookings
                .filter((b) => b.payment_status !== "paid" && b.status !== "cancelled")
                .slice(0, 6)
                .map((b) => (
                  <div key={b.id} className="flex items-center justify-between gap-2 py-2.5">
                    <span>
                      <strong className="font-mono text-[#38BDF8]">{b.code}</strong> · {b.customer_name} (Belum lunas)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBookingAction(b.id, "mark_paid")}
                      className="cursor-pointer rounded-full bg-[#FFD60A] px-3 py-1 text-[11px] font-extrabold text-[#0B0F17]"
                    >
                      Konfirmasi Lunas
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. DENAH LIVE */}
      {section === "denah" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-extrabold">Denah Live Meja</h1>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {stations.map((st) => {
              const active = bookings.find(
                (b) => b.station_id === st.id && b.status === "checked_in"
              );
              const booked = bookings.find(
                (b) => b.station_id === st.id && b.status === "confirmed"
              );
              const colorClass = active
                ? "border-[#38BDF8] bg-[#38BDF8]/15"
                : booked
                  ? "border-[#FFD60A] bg-[#FFD60A]/10"
                  : "border-[#232A38] bg-[#121722]";
              return (
                <div key={st.id} className={`rounded-xl border p-4 ${colorClass}`}>
                  <p className="font-display text-base font-extrabold">{st.name}</p>
                  <p className="mt-0.5 text-[11px] font-bold text-slate-300">
                    {active ? "Dimainkan" : booked ? "Dibooking" : "Kosong"}
                  </p>
                  {active && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleBookingAction(active.id, "extend", { extraMinutes: 60 })}
                        className="cursor-pointer rounded bg-[#38BDF8] px-2.5 py-1 text-[10px] font-extrabold text-[#0B0F17]"
                      >
                        +1 Jam
                      </button>
                      <button
                        type="button"
                        onClick={() => handleBookingAction(active.id, "complete")}
                        className="cursor-pointer rounded bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white"
                      >
                        Akhiri
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. BOOKING */}
      {section === "booking" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-extrabold">Manajemen Booking</h1>
            <div className="flex gap-2">
              <input
                type="search"
                value={bookingQuery}
                onChange={(e) => setBookingQuery(e.target.value)}
                placeholder="Cari nama / WA / kode..."
                className="rounded-lg border border-[#232A38] bg-[#121722] px-3 py-1.5 text-xs text-white outline-none focus:border-[#38BDF8]"
              />
              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value)}
                className="rounded-lg border border-[#232A38] bg-[#121722] px-2.5 py-1.5 text-xs text-white"
              >
                <option value="all">Semua</option>
                <option value="pending">Menunggu</option>
                <option value="confirmed">Lunas</option>
                <option value="checked_in">Check-In</option>
                <option value="completed">Selesai</option>
                <option value="cancelled">Batal</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#232A38] bg-[#121722]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#232A38] text-[10px] uppercase text-slate-400">
                <tr>
                  <th className="p-3">Kode</th>
                  <th className="p-3">Pelanggan</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Bayar</th>
                  <th className="p-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3 font-mono font-bold text-[#38BDF8]">{b.code}</td>
                    <td className="p-3 font-semibold text-white">{b.customer_name}</td>
                    <td className="p-3">{b.status}</td>
                    <td className="p-3">{b.payment_status}</td>
                    <td className="flex flex-wrap gap-1.5 p-3">
                      {b.payment_status !== "paid" && b.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => handleBookingAction(b.id, "mark_paid")}
                          className="cursor-pointer rounded bg-[#FFD60A] px-2 py-1 text-[10px] font-extrabold text-[#0B0F17]"
                        >
                          Lunas
                        </button>
                      )}
                      {b.status === "confirmed" && (
                        <button
                          type="button"
                          onClick={() => handleBookingAction(b.id, "checkin")}
                          className="cursor-pointer rounded bg-emerald-400 px-2 py-1 text-[10px] font-extrabold text-[#0B0F17]"
                        >
                          Check-in
                        </button>
                      )}
                      {b.status !== "cancelled" && b.status !== "completed" && (
                        <button
                          type="button"
                          onClick={() => {
                            const r = window.prompt("Alasan pembatalan:");
                            if (r?.trim()) void handleBookingAction(b.id, "cancel", { reason: r.trim() });
                          }}
                          className="cursor-pointer rounded bg-rose-500/20 px-2 py-1 text-[10px] font-bold text-rose-300"
                        >
                          Batal
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. SCAN QR */}
      {section === "scan" && (
        <div className="mx-auto max-w-md space-y-4">
          <h1 className="font-display text-2xl font-extrabold">Scan QR / Check-In</h1>
          <p className="text-xs text-slate-400">
            Tempelkan token QR bertanda tangan atau masukkan kode booking / Order ID Tal.Food.
          </p>
          <form onSubmit={handleScan} className="space-y-3 rounded-xl border border-[#232A38] bg-[#121722] p-4">
            <input
              type="text"
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Kode booking (mis. RN84A2) atau token QR..."
              className="w-full rounded-lg border border-[#232A38] bg-[#0B0F17] px-3 py-2.5 font-mono text-sm text-white outline-none focus:border-[#FFD60A]"
            />
            <button
              type="submit"
              className="w-full cursor-pointer rounded-lg bg-[#FFD60A] py-2.5 text-sm font-extrabold text-[#0B0F17]"
            >
              Verifikasi Check-In
            </button>
          </form>
        </div>
      )}

      {/* 5. TAL.FOOD ORDER BOARD */}
      {section === "pesanan" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-extrabold">Papan Pesanan Tal.Food</h1>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
            {FOOD_FLOW.map((col) => (
              <div key={col} className="space-y-2 rounded-xl border border-[#232A38] bg-[#121722] p-3">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#FFD60A]">
                  {col}
                </h2>
                {foodOrders
                  .flatMap((o) =>
                    (o.shop_orders && o.shop_orders.length > 0
                      ? o.shop_orders
                      : [{ shopId: "default", shopName: "Tal.Food", status: o.status }]
                    ).map((s) => ({ order: o, shop: s }))
                  )
                  .filter(({ shop }) => shop.status === col)
                  .map(({ order, shop }) => {
                    const nextIdx = FOOD_FLOW.indexOf(col) + 1;
                    const nextStatus = FOOD_FLOW[nextIdx];
                    return (
                      <div key={`${order.code}-${shop.shopId}`} className="space-y-2 rounded-lg border border-[#232A38] bg-[#0B0F17] p-3 text-xs">
                        <p className="font-mono font-bold text-[#38BDF8]">{order.code}</p>
                        <p className="font-bold text-white">{shop.shopName}</p>
                        <p className="text-[11px] text-slate-400">
                          Booking: {order.booking_code ?? "—"} · {formatRupiah(order.total_idr)}
                        </p>
                        {nextStatus && (
                          <button
                            type="button"
                            onClick={() => handleFoodStatus(order.code, shop.shopId, nextStatus)}
                            className="w-full cursor-pointer rounded bg-[#38BDF8] py-1.5 text-[11px] font-extrabold text-[#0B0F17]"
                          >
                            Lanjut → {nextStatus}
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6. GAME */}
      {section === "game" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-extrabold">Katalog Game ({games.length})</h1>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {games.map((g) => (
              <div key={g.id} className="rounded-lg border border-[#232A38] bg-[#121722] p-3 text-xs font-bold text-white">
                {g.title}
                {g.genre && <span className="ml-2 text-slate-400">· {g.genre}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 7. PENGATURAN */}
      {section === "pengaturan" && (
        <div className="max-w-lg space-y-4 rounded-xl border border-[#232A38] bg-[#121722] p-5">
          <h1 className="font-display text-xl font-extrabold">Jam Buka &amp; Zona Waktu</h1>
          <p className="text-xs text-slate-300">Senin – Jumat: <strong>10.20 – 21.00 WIB</strong></p>
          <p className="text-xs text-slate-300">Sabtu – Minggu: <strong>14.00 – 00.00 WIB</strong></p>
          <p className="text-xs text-[#38BDF8]">Zona waktu server: <strong>Asia/Jakarta</strong></p>
        </div>
      )}

      {/* 8. PELANGGAN */}
      {section === "pelanggan" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-extrabold">Riwayat Pelanggan</h1>
          <div className="divide-y divide-white/10 rounded-xl border border-[#232A38] bg-[#121722] px-4 text-xs">
            {bookings.slice(0, 30).map((b) => (
              <div key={b.id} className="flex justify-between py-3">
                <span>{b.customer_name} · {b.customer_phone ?? "—"}</span>
                <span className="font-mono text-[#38BDF8]">{b.code} ({b.status})</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. LAPORAN & CSV */}
      {section === "laporan" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h1 className="font-display text-2xl font-extrabold">Laporan Pendapatan</h1>
            <button
              type="button"
              onClick={exportCsv}
              className="cursor-pointer rounded-full bg-[#FFD60A] px-5 py-2 text-xs font-extrabold text-[#0B0F17]"
            >
              Ekspor CSV
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#232A38] bg-[#121722] p-5">
              <p className="text-xs text-slate-400">Pendapatan PS (Hari Ini)</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-[#38BDF8]">
                {formatRupiah(stats.psRevenueToday)}
              </p>
            </div>
            <div className="rounded-xl border border-[#232A38] bg-[#121722] p-5">
              <p className="text-xs text-slate-400">Pendapatan Tal.Food (Hari Ini)</p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-[#FFD60A]">
                {formatRupiah(stats.foodRevenueToday)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 10. AUDIT LOG (READ-ONLY) */}
      {section === "log" && (
        <div className="space-y-4">
          <h1 className="font-display text-2xl font-extrabold">Log Aktivitas Admin (Permanen)</h1>
          <div className="divide-y divide-white/10 rounded-xl border border-[#232A38] bg-[#121722] px-4 text-xs">
            {auditLogs.map((l) => (
              <div key={l.id} className="flex flex-wrap justify-between gap-2 py-3">
                <span>
                  <strong className="text-[#FFD60A]">{l.actor_role}</strong> · {l.action} ({l.entity} {l.entity_id ?? ""})
                </span>
                <span className="font-mono text-slate-400">
                  {new Date(l.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                </span>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="py-6 text-center text-slate-400">Belum ada log tercatat.</p>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
