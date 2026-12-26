"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell, type AdminSection } from "@/components/admin/AdminShell";
import { Kosi } from "@/components/ui/Kosi";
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
  const [showPassword, setShowPassword] = useState(false);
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
      <div className="relative flex min-h-dvh flex-col items-center justify-center gap-3 overflow-hidden bg-[#0B0F17] p-6 text-slate-400">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-[340px] w-[520px] -translate-x-1/2 rounded-full bg-[#38BDF8]/[0.07] blur-[90px]"
        />
        <Kosi size={40} mood="happy" />
        <p className="text-xs font-semibold tracking-wide text-slate-400">
          Memeriksa sesi staf...
        </p>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#0B0F17] px-4 py-10">
        {/* Subtle studio ambiance */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-dark-grid opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-[#38BDF8]/[0.11] blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-1/4 h-[300px] w-[420px] rounded-full bg-[#FFD60A]/[0.06] blur-[120px]"
        />

        <div className="relative z-10 w-full max-w-[400px]">
          {/* Brand header */}
          <div className="mb-7 flex flex-col items-center text-center">
            <div className="mb-3.5 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-[#121722] shadow-[0_12px_32px_-8px_rgba(0,0,0,0.75)]">
              <Kosi size={38} mood="happy" />
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#38BDF8]/25 bg-[#38BDF8]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#7FE3FF]">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
              </svg>
              Akses Terbatas Staf
            </div>
            <h1 className="mt-3 font-display text-[28px] font-extrabold leading-tight tracking-tight text-white">
              Rental.in <span className="text-[#FFD60A]">Admin</span>
            </h1>
            <p className="mt-1.5 max-w-[290px] text-[13px] leading-relaxed text-slate-400">
              Panel operasional studio &amp; pesanan Tal.Food.
            </p>
          </div>

          {/* Login card */}
          <form
            onSubmit={handleLogin}
            className="relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#121722]/90 p-6 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#38BDF8]/45 to-transparent"
            />

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="admin-identifier"
                  className="mb-1.5 block text-[12px] font-bold tracking-wide text-slate-200"
                >
                  Username / Email Staf
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M20 21a8 8 0 0 0-16 0" />
                    </svg>
                  </span>
                  <input
                    id="admin-identifier"
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="Masukkan username staf"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#232A38] bg-[#0B0F17]/85 pl-10 pr-3.5 text-sm text-white placeholder:text-slate-600 outline-none transition-all focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="mb-1.5 block text-[12px] font-bold tracking-wide text-slate-200"
                >
                  Password
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="4" y="11" width="16" height="10" rx="2" />
                      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                    </svg>
                  </span>
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-xl border border-[#232A38] bg-[#0B0F17]/85 pl-10 pr-11 text-sm text-white placeholder:text-slate-600 outline-none transition-all focus:border-[#38BDF8] focus:ring-2 focus:ring-[#38BDF8]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                    className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-slate-500 transition-colors hover:text-slate-200"
                  >
                    {showPassword ? (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {mfaRequired && (
                <div className="pt-0.5">
                  <label
                    htmlFor="admin-totp"
                    className="mb-1.5 flex items-center justify-between text-[12px] font-bold tracking-wide text-[#FFD60A]"
                  >
                    <span>Kode 2FA Authenticator</span>
                    <span className="text-[10px] font-semibold uppercase text-slate-400">6 digit</span>
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#FFD60A]/80">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
                        <path d="m9 12 2 2 4-4" />
                      </svg>
                    </span>
                    <input
                      id="admin-totp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      placeholder="000000"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))}
                      className="h-11 w-full rounded-xl border border-[#FFD60A]/45 bg-[#0B0F17]/85 pl-10 pr-4 text-center font-mono text-base font-bold tracking-[0.35em] text-[#FFD60A] placeholder:tracking-[0.25em] placeholder:text-slate-600 outline-none transition-all focus:border-[#FFD60A] focus:ring-2 focus:ring-[#FFD60A]/20"
                    />
                  </div>
                </div>
              )}

              {loginError && (
                <div
                  role="alert"
                  className="flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300"
                >
                  <svg className="shrink-0" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="8" x2="12" y2="12" />
                    <line x1="12" y1="16" x2="12.01" y2="16" />
                  </svg>
                  <span>{loginError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loginLoading}
                className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#38BDF8] to-[#7FE3FF] text-sm font-extrabold text-[#0B0F17] shadow-[0_8px_24px_-8px_rgba(56,189,248,0.55)] transition-all hover:brightness-105 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loginLoading ? (
                  <>
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3.5" />
                      <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v3.5A4.5 4.5 0 0 0 7.5 12H4Z" />
                    </svg>
                    <span>Memverifikasi...</span>
                  </>
                ) : (
                  <>
                    <span>Masuk Admin</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12h14" />
                      <path d="m13 6 6 6-6 6" />
                    </svg>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Footer security meta */}
          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="11" width="16" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
            </svg>
            <span>Terenkripsi · Maks. 5 percobaan · Sesi 8 jam</span>
          </div>
        </div>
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
