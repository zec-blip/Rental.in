"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { AdminShell, type AdminSection, type SidebarFavoriteGame } from "@/components/admin/AdminShell";
import { AdminQrScanner } from "@/components/admin/AdminQrScanner";
import { AdminTimelineSchedule } from "@/components/admin/AdminTimelineSchedule";
import { AdminGameCatalog } from "@/components/admin/AdminGameCatalog";
import { PressButton } from "@/components/admin/AdminMotionPrimitives";
import { adminPageVariants } from "@/lib/admin/motion";
import {
  BookingNotchCard,
  CancelReasonModal,
  ConfirmPaymentModal,
  ZoneFolderCard,
  type ZoneKey,
} from "@/components/admin/AdminReferencePrimitives";
import { AdminReportView } from "@/components/admin/AdminReportView";
import { AdminTodaySummary } from "@/components/admin/AdminTodaySummary";
import { AdminMobileToday, type MobileZoneSummary } from "@/components/admin/AdminMobileToday";
import { FilterPillDropdown } from "@/components/admin/FilterPillDropdown";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  IconCrown,
  IconDice,
  IconGamepad,
  IconRefresh,
} from "@/components/admin/AdminIcons";
import { Kosi } from "@/components/ui/Kosi";
import { formatRupiah } from "@/lib/domain/codes";
import {
  formatMinutesRemaining,
  formatTimeJkt,
  formatWaitingDuration,
  getBookingDisplayStatus,
  getClampedRemainingMs,
  getDateJkt,
  getStationGroup,
  naturalCompareNames,
} from "@/lib/admin/normalize";

interface AdminBooking {
  id: string;
  code: string;
  station_id: string;
  station_name?: string;
  customer_name: string;
  customer_phone?: string;
  start_at: string;
  end_at: string;
  start_ms: number;
  end_ms: number;
  status: string;
  payment_status: string;
  amount_idr: number;
  created_at?: string;
}

interface AdminStation {
  id: string;
  name: string;
  type?: string;
  console?: string;
  capacity?: number;
  price_per_hour?: number;
}

interface FoodItem {
  id?: string;
  name?: string;
  qty?: number;
  price?: number;
  shopId?: string;
}

interface ShopOrder {
  shopId: string;
  shopName: string;
  status: string;
  eta?: string;
  note?: string;
  items?: FoodItem[];
  subtotal?: number;
}

interface AdminFoodOrder {
  id: string;
  code: string;
  booking_code?: string | null;
  station_id?: string;
  station_name?: string;
  customer_name?: string;
  total_idr: number;
  status: string;
  payment_status?: string;
  payment_label?: string;
  note?: string;
  created_at: string;
  shop_orders?: ShopOrder[];
}

interface AdminAuditLog {
  id: string;
  actor_role: string;
  action: string;
  entity: string;
  entity_id?: string;
  created_at: string;
}

interface AdminStaffRequest {
  id: string;
  booking_id: string;
  station_id: string;
  station_name?: string;
  request_type: string;
  note?: string | null;
  status: string;
  created_at: string;
}

const STAFF_LABEL_MAP: Record<string, string> = {
  stik_tambahan: "Stik tambahan",
  ganti_game: "Ganti game",
  kendala_teknis: "Masalah TV/suara",
  panggil_staf: "Panggil staf",
};

function playAdminAlertChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(784, ctx.currentTime);
    osc.frequency.setValueAtTime(1046, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.38);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {
    // ignore autoplay restriction
  }
}

const FOOD_TABS = [
  { key: "diterima", label: "Diterima", next: "disiapkan", cta: "Mulai siapkan" },
  { key: "disiapkan", label: "Disiapkan", next: "diantar", cta: "Antar" },
  { key: "diantar", label: "Diantar", next: "sampai", cta: "Selesai" },
  { key: "sampai", label: "Sampai", next: null, cta: null },
] as const;

type FoodTabKey = (typeof FOOD_TABS)[number]["key"];

type StationStateKind = "kosong" | "dibooking" | "dimainkan" | "hampir_habis";

interface ComputedStationState {
  station: AdminStation;
  kind: StationStateKind;
  activeBooking: AdminBooking | null;
  nextBooking: AdminBooking | null;
}

function formatShortDate(iso?: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
  }).format(d);
}

export default function InternalAdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [displayName, setDisplayName] = useState("");
  const [section, setSection] = useState<AdminSection>("dashboard");

  // Login form (preserved untouched)
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  // Overview data (init 0 for Next.js 16 prerender; populated immediately from server / effect)
  const [serverNowMs, setServerNowMs] = useState<number>(0);
  const [todayJkt, setTodayJkt] = useState<string>("");
  const [refreshing, setRefreshing] = useState(false);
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
  const [staffRequests, setStaffRequests] = useState<AdminStaffRequest[]>([]);
  const [games, setGames] = useState<
    { id: string; title: string; genre?: string; cover_url?: string | null }[]
  >([]);
  const [pinnedGameIds, setPinnedGameIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem("rentalin_fav_games_admin");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.map(String);
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [realtimeDisconnected, setRealtimeDisconnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const prevAlertCountsRef = useRef<{ food: number; staff: number; ready: boolean }>({
    food: 0,
    staff: 0,
    ready: false,
  });
  const [bookingQuery, setBookingQuery] = useState("");
  const [bookingStatusFilter, setBookingStatusFilter] = useState("all");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Denah selection & move state
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [moveTargetId, setMoveTargetId] = useState<string>("");

  // Reference "Hari Ini" filters & booking detail / cancel modal
  const [adminSearch, setAdminSearch] = useState("");
  const [dashStatusFilter, setDashStatusFilter] = useState<string>("all");
  const [dashZoneFilter, setDashZoneFilter] = useState<ZoneKey | "all">("all");
  const [dashDayOffset, setDashDayOffset] = useState<number>(0);
  const [dashPayFilter, setDashPayFilter] = useState<string>("all");
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdminBooking | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [payTarget, setPayTarget] = useState<{
    kind: "booking" | "food";
    id: string;
    code: string;
    title: string;
    amount: number;
    methodLabel?: string;
  } | null>(null);
  const [payBusy, setPayBusy] = useState(false);

  // Tal.Food active status tab
  const [foodTab, setFoodTab] = useState<FoodTabKey>("diterima");

  // Scan state
  const [scanBusy, setScanBusy] = useState(false);
  const [scanResult, setScanResult] = useState<{
    ok: boolean;
    message: string;
    unpaid?: boolean;
    bookingId?: string;
    bookingCode?: string;
    customerName?: string;
    stationName?: string;
    startAt?: string;
    endAt?: string;
    paymentStatus?: string;
  } | null>(null);

  const loadData = useCallback(async (scope = "dashboard") => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/admin/overview?scope=${scope}`, { cache: "no-store" });
      if (res.status === 401) {
        setIsAuthenticated(false);
        return;
      }
      if (!res.ok) return;
      const json = await res.json();
      setIsAuthenticated(true);
      setDisplayName(json.displayName ?? "Admin");
      setServerNowMs(json.serverNow ? Date.parse(json.serverNow) : Date.now());
      setTodayJkt(json.todayJkt ?? "");
      setStats(json.stats);
      const nextFood: AdminFoodOrder[] = json.foodOrders ?? [];
      const nextStaff: AdminStaffRequest[] = json.staffRequests ?? [];
      const newFoodCount = nextFood.filter((f) => f.status === "diterima").length;
      const newStaffCount = nextStaff.filter((r) => r.status === "pending").length;
      if (
        prevAlertCountsRef.current.ready &&
        soundEnabled &&
        (newFoodCount > prevAlertCountsRef.current.food ||
          newStaffCount > prevAlertCountsRef.current.staff)
      ) {
        playAdminAlertChime();
        setActionMsg(
          newStaffCount > prevAlertCountsRef.current.staff
            ? "Ada panggilan staf baru."
            : "Ada pesanan Tal.Food baru."
        );
      }
      prevAlertCountsRef.current = { food: newFoodCount, staff: newStaffCount, ready: true };

      setStations(json.stations ?? []);
      setBookings(json.bookings ?? []);
      setFoodOrders(nextFood);
      setStaffRequests(nextStaff);
      setGames(json.games ?? []);
      if (scope === "logs") setAuditLogs(json.auditLogs ?? []);
    } finally {
      setRefreshing(false);
    }
  }, [soundEnabled]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/auth", { cache: "no-store" });
        if (!cancelled && res.ok) {
          const json = await res.json();
          setIsAuthenticated(Boolean(json.ok));
          setDisplayName(json.session?.displayName ?? "Admin");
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

  // Auto-refresh clock tick every 30s + Supabase Realtime + 10s fallback
  const loadDataRef = useRef(loadData);
  useEffect(() => {
    loadDataRef.current = loadData;
  }, [loadData]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const tickId = window.setInterval(() => setServerNowMs(Date.now()), 30000);
    const pollId = window.setInterval(() => void loadDataRef.current("dashboard"), 10000);

    if (!isSupabaseConfigured()) {
      return () => {
        window.clearInterval(tickId);
        window.clearInterval(pollId);
      };
    }

    const sb = getSupabaseBrowserClient();
    if (!sb) {
      return () => {
        window.clearInterval(tickId);
        window.clearInterval(pollId);
      };
    }

    const channel = sb
      .channel("admin-realtime-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () =>
        void loadDataRef.current("dashboard")
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "food_orders" }, () =>
        void loadDataRef.current("dashboard")
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "staff_requests" }, () =>
        void loadDataRef.current("dashboard")
      )
      .subscribe((status) => {
        if (status === "SUBSCRIBED") {
          setRealtimeDisconnected(false);
          void loadDataRef.current("dashboard");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setRealtimeDisconnected(true);
        }
      });

    return () => {
      window.clearInterval(tickId);
      window.clearInterval(pollId);
      void sb.removeChannel(channel);
    };
  }, [isAuthenticated]);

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
      setIsAuthenticated(true);
      setDisplayName(json.displayName ?? "Admin");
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
    setIsAuthenticated(false);
    setSection("dashboard");
  };

  const handleBookingAction = useCallback(
    async (
      bookingId: string,
      action: "mark_paid" | "mark_refunded" | "checkin" | "complete" | "cancel" | "extend" | "move",
      extra?: { reason?: string; internalNote?: string; extraMinutes?: number; targetStationId?: string }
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
        return false;
      }
      setActionMsg("Berhasil diperbarui.");
      setMoveTargetId("");
      await loadData(section === "log" ? "logs" : "dashboard");
      return true;
    },
    [loadData, section]
  );

  const handleScanCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim();
      if (!code || scanBusy) return;
      setScanBusy(true);
      try {
        const res = await fetch("/api/admin/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: code }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.ok) {
          setScanResult({
            ok: true,
            message: json.message ?? "Check-in berhasil",
            bookingCode: json.booking?.code ?? json.orderId,
            customerName: json.booking?.customerName ?? json.customerName,
            stationName: json.booking?.stationName,
            startAt: json.booking?.startAt,
            endAt: json.booking?.endAt,
            paymentStatus: json.booking?.paymentStatus ?? json.paymentStatus ?? "paid",
          });
          await loadData("dashboard");
        } else {
          setScanResult({
            ok: false,
            message: json.error ?? "QR atau kode tidak valid.",
            unpaid: Boolean(json.unpaid),
            bookingId: json.bookingId,
            bookingCode: json.bookingCode,
            customerName: json.customerName,
            stationName: json.stationName,
            startAt: json.startAt,
            endAt: json.endAt,
            paymentStatus: json.paymentStatus,
          });
        }
      } finally {
        setScanBusy(false);
      }
    },
    [loadData, scanBusy]
  );

  const handleFoodStatus = useCallback(
    async (orderId: string, shopId: string, status: string, reason?: string) => {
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
      setActionMsg(`Pesanan ${orderId} dipindahkan ke "${status}".`);
      await loadData("dashboard");
    },
    [loadData]
  );

  const exportCsv = () => {
    const rows = [
      ["Tipe", "Kode", "Nama", "Jadwal", "Status", "Bayar", "Total IDR"],
      ...bookings.map((b) => [
        "PS",
        b.code,
        b.customer_name,
        b.start_at ? `${formatShortDate(b.start_at)} ${formatTimeJkt(b.start_at)}-${formatTimeJkt(b.end_at)}` : "",
        b.status,
        b.payment_status,
        String(b.amount_idr || 0),
      ]),
      ...foodOrders.map((f) => [
        "Tal.Food",
        f.code,
        f.booking_code ?? "",
        formatShortDate(f.created_at),
        f.status,
        f.payment_status ?? "unpaid",
        String(f.total_idr || 0),
      ]),
    ];
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-rentalin.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  // Compute time-accurate station statuses (Asia/Jakarta, ignore past bookings!)
  const stationStates = useMemo<ComputedStationState[]>(() => {
    const activeDay = todayJkt || getDateJkt(serverNowMs);
    return stations.map((st) => {
      const relevant = bookings
        .filter(
          (b) =>
            b.station_id === st.id &&
            b.status !== "cancelled" &&
            b.status !== "done" &&
            b.status !== "no_show" &&
            b.status !== "completed" &&
            b.status !== "expired"
        )
        .sort((a, b) => a.start_ms - b.start_ms);

      // Currently playing (checked_in and not yet ended)
      const playing = relevant.find((b) => b.status === "checked_in" && b.end_ms > serverNowMs) ?? null;

      // Today's upcoming or current-window confirmed/pending booking (must NOT have ended already!)
      const upcomingToday =
        relevant.find(
          (b) =>
            b.id !== playing?.id &&
            b.end_ms > serverNowMs &&
            getDateJkt(b.start_at) === activeDay
        ) ?? null;

      if (playing) {
        const remainingMin = getClampedRemainingMs(playing.start_ms, playing.end_ms, serverNowMs) / 60000;
        return {
          station: st,
          kind: remainingMin <= 15 ? "hampir_habis" : "dimainkan",
          activeBooking: playing,
          nextBooking: upcomingToday,
        };
      }

      // Show "dibooking" ONLY if booking window is active right now or starts within next 2 hours today
      if (upcomingToday && upcomingToday.start_ms <= serverNowMs + 2 * 60 * 60 * 1000) {
        return {
          station: st,
          kind: "dibooking",
          activeBooking: upcomingToday,
          nextBooking: null,
        };
      }

      return {
        station: st,
        kind: "kosong",
        activeBooking: null,
        nextBooking: upcomingToday,
      };
    });
  }, [stations, bookings, serverNowMs, todayJkt]);

  const groupedStations = useMemo(() => {
    const groups: { title: "VIP Room" | "PS4" | "Meja Board"; items: ComputedStationState[] }[] = [
      { title: "VIP Room", items: [] },
      { title: "PS4", items: [] },
      { title: "Meja Board", items: [] },
    ];
    for (const s of stationStates) {
      const g = getStationGroup(s.station.name, s.station.type);
      groups.find((x) => x.title === g)?.items.push(s);
    }
    for (const g of groups) {
      g.items.sort((a, b) => naturalCompareNames(a.station.name, b.station.name));
    }
    return groups;
  }, [stationStates]);

  // Flatten food shop orders for tab counts and display
  const flatFoodEntries = useMemo(() => {
    return foodOrders.flatMap((o) => {
      const shops =
        o.shop_orders && o.shop_orders.length > 0
          ? o.shop_orders
          : [{ shopId: "official-rentalin", shopName: "Tal.Food", status: o.status, items: [] }];
      return shops.map((shop) => ({ order: o, shop }));
    });
  }, [foodOrders]);

  const foodCounts = useMemo(() => {
    const c: Record<FoodTabKey, number> = {
      diterima: 0,
      disiapkan: 0,
      diantar: 0,
      sampai: 0,
    };
    for (const { shop } of flatFoodEntries) {
      if (shop.status in c) c[shop.status as FoodTabKey] += 1;
    }
    return c;
  }, [flatFoodEntries]);

  const handleStaffRequestStatus = useCallback(
    async (id: string, status: "diproses" | "selesai") => {
      setActionMsg(null);
      const res = await fetch("/api/admin/staff-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setActionMsg(json.error ?? "Panggilan gagal diproses, coba lagi.");
        return;
      }
      setActionMsg(status === "selesai" ? "Panggilan staf selesai." : "Panggilan staf sedang diproses.");
      await loadData("dashboard");
    },
    [loadData]
  );

  // Dashboard operational lists
  const needActionItems = useMemo(() => {
    const list: {
      id: string;
      tag: string;
      tagClass: string;
      title: string;
      subtitle: string;
      cta: string;
      onClick: () => void;
    }[] = [];

    const activeDay = todayJkt || getDateJkt(serverNowMs);

    // 0. Panggilan staf dari meja pelanggan
    for (const r of staffRequests) {
      if (r.status === "selesai" || r.status === "done" || r.status === "completed") continue;
      const isProcessing = r.status === "diproses" || r.status === "in_progress";
      list.push({
        id: `staff-${r.id}`,
        tag: isProcessing ? "Diproses" : "Panggil staf",
        tagClass: isProcessing ? "bg-[#38BDF8]/20 text-[#7FE3FF]" : "bg-amber-500/20 text-[#FFD60A]",
        title: `${STAFF_LABEL_MAP[r.request_type] ?? r.request_type} · ${r.station_name ?? "Meja"}`,
        subtitle: `${r.note ? `"${r.note}" · ` : ""}${formatWaitingDuration(r.created_at, serverNowMs)}`,
        cta: isProcessing ? "Selesai" : "Proses",
        onClick: () => void handleStaffRequestStatus(r.id, isProcessing ? "selesai" : "diproses"),
      });
    }

    // 1. Waktu hampir habis (≤ 15 menit)
    for (const st of stationStates) {
      if (st.kind === "hampir_habis" && st.activeBooking) {
        const b = st.activeBooking;
        list.push({
          id: `exp-${b.id}`,
          tag: "Hampir habis",
          tagClass: "bg-rose-500/20 text-rose-300",
          title: `${b.customer_name} · ${st.station.name}`,
          subtitle: `Sisa ${formatMinutesRemaining(b.end_ms, serverNowMs)} (sampai ${formatTimeJkt(b.end_at)})`,
          cta: "Akhiri",
          onClick: () => void handleBookingAction(b.id, "complete"),
        });
      }
    }

    // 2. Pesanan Tal.Food belum diproses (diterima)
    for (const { order, shop } of flatFoodEntries) {
      if (shop.status === "diterima") {
        list.push({
          id: `food-${order.code}-${shop.shopId}`,
          tag: "Pesanan baru",
          tagClass: "bg-[#FFD60A]/20 text-[#FFD60A]",
          title: `${shop.shopName} · ${order.station_name ?? "Meja"}`,
          subtitle: `${order.code} · ${formatWaitingDuration(order.created_at, serverNowMs)} · ${formatRupiah(order.total_idr)}`,
          cta: "Mulai siapkan",
          onClick: () => void handleFoodStatus(order.code, shop.shopId, "disiapkan"),
        });
      }
    }

    // 3. Belum bayar (booking aktif hari ini/mendatang)
    for (const b of bookings) {
      if (
        b.payment_status !== "paid" &&
        b.status !== "cancelled" &&
        b.status !== "done" &&
        b.status !== "no_show" &&
        b.end_ms > serverNowMs
      ) {
        list.push({
          id: `pay-${b.id}`,
          tag: "Belum bayar",
          tagClass: "bg-amber-500/20 text-amber-200",
          title: `${b.customer_name} · ${b.station_name}`,
          subtitle: `${formatShortDate(b.start_at)} ${formatTimeJkt(b.start_at)}–${formatTimeJkt(b.end_at)} · ${formatRupiah(b.amount_idr)}`,
          cta: "Terima bayar",
          onClick: () => void handleBookingAction(b.id, "mark_paid"),
        });
      }
    }

    // 4. Menunggu check-in (lunas, jadwal hari ini & sudah masuk 15 mnt sebelum mulai)
    for (const b of bookings) {
      if (
        b.status === "confirmed" &&
        b.payment_status === "paid" &&
        getDateJkt(b.start_at) === activeDay &&
        b.end_ms > serverNowMs &&
        serverNowMs >= b.start_ms - 15 * 60 * 1000
      ) {
        list.push({
          id: `ci-${b.id}`,
          tag: "Siap check-in",
          tagClass: "bg-[#38BDF8]/20 text-[#7FE3FF]",
          title: `${b.customer_name} · ${b.station_name}`,
          subtitle: `${formatTimeJkt(b.start_at)}–${formatTimeJkt(b.end_at)} · Kode ${b.code}`,
          cta: "Check-in",
          onClick: () => void handleBookingAction(b.id, "checkin"),
        });
      }
    }

    return list;
  }, [
    staffRequests,
    stationStates,
    flatFoodEntries,
    bookings,
    serverNowMs,
    todayJkt,
    handleStaffRequestStatus,
    handleBookingAction,
    handleFoodStatus,
  ]);

  const playingNow = useMemo(
    () => stationStates.filter((s) => s.kind === "dimainkan" || s.kind === "hampir_habis"),
    [stationStates]
  );

  const upcomingBookings = useMemo(() => {
    return bookings
      .filter(
        (b) =>
          (b.status === "confirmed" || b.status === "pending") &&
          b.end_ms > serverNowMs
      )
      .sort((a, b) => a.start_ms - b.start_ms)
      .slice(0, 6);
  }, [bookings, serverNowMs]);

  const handleTogglePinGame = useCallback(
    (gameId: string) => {
      setPinnedGameIds((prev) => {
        const next = prev.includes(gameId)
          ? prev.filter((id) => id !== gameId)
          : [gameId, ...prev];
        try {
          window.localStorage.setItem("rentalin_fav_games_admin", JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [displayName]
  );

  // Top 5 favorite games: pinned first, then most played in last 30 days
  const favoriteGames = useMemo<SidebarFavoriteGame[]>(() => {
    const cutoffMs = serverNowMs - 30 * 86400000;
    const playCounts = new Map<string, number>();
    for (const b of bookings as (AdminBooking & { game_id?: string | null })[]) {
      if (!b.game_id || b.status === "cancelled") continue;
      const t = b.start_ms || (b.created_at ? Date.parse(b.created_at) : 0);
      if (t >= cutoffMs) {
        playCounts.set(String(b.game_id), (playCounts.get(String(b.game_id)) ?? 0) + 1);
      }
    }
    const items: SidebarFavoriteGame[] = games.map((g) => ({
      id: g.id,
      title: g.title,
      coverUrl: g.cover_url ?? null,
      playCount: playCounts.get(g.id) ?? 0,
      pinned: pinnedGameIds.includes(g.id),
    }));
    items.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (b.playCount !== a.playCount) return b.playCount - a.playCount;
      return a.title.localeCompare(b.title);
    });
    return items.slice(0, 5);
  }, [games, bookings, pinnedGameIds, serverNowMs]);

  const selectedStationState = useMemo(
    () => stationStates.find((s) => s.station.id === selectedStationId) ?? null,
    [stationStates, selectedStationId]
  );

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

  if (!isAuthenticated) {
    return (
      <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#0B0F17] px-4 py-10">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-dark-grid opacity-55" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[680px] -translate-x-1/2 rounded-full bg-[#38BDF8]/[0.11] blur-[110px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 right-1/4 h-[300px] w-[420px] rounded-full bg-[#FFD60A]/[0.06] blur-[120px]"
        />

        <div className="relative z-10 w-full max-w-[360px]">
          <div className="mb-8 flex flex-col items-center text-center">
            <Kosi size={56} mood="happy" />
            <h1 className="mt-4 font-display text-[28px] font-extrabold leading-tight tracking-tight text-white">
              Rental.in <span className="text-[#FFD60A]">Admin</span>
            </h1>
            <p className="mt-1.5 max-w-[290px] text-[13px] leading-relaxed text-slate-400">
              Panel operasional studio &amp; pesanan Tal.Food.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-identifier" className="mb-1.5 block text-[12px] font-bold tracking-wide text-slate-200">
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
              <label htmlFor="admin-password" className="mb-1.5 block text-[12px] font-bold tracking-wide text-slate-200">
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
                <label htmlFor="admin-totp" className="mb-1.5 flex items-center justify-between text-[12px] font-bold tracking-wide text-[#FFD60A]">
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
              <div role="alert" className="flex items-center gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-semibold text-rose-300">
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
          </form>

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
      String(b.customer_phone ?? "").toLowerCase().includes(q) ||
      String(b.station_name ?? "").toLowerCase().includes(q);
    const okS = bookingStatusFilter === "all" || b.status === bookingStatusFilter;
    return okQ && okS;
  });

  const renderStationDetailContent = (st: ComputedStationState) => {
    const b = st.activeBooking;
    const otherStations = stations.filter((x) => x.id !== st.station.id);
    return (
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {getStationGroup(st.station.name, st.station.type)}
            </p>
            <h2 className="font-display text-xl font-extrabold text-white">
              {st.station.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setSelectedStationId(null)}
            className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-300 hover:bg-white/15"
          >
            Tutup
          </button>
        </div>

        {/* Status row: crisp dot + text (NO green box!) */}
        <div className="space-y-2 border-b border-[#232A38] pb-4 text-xs">
          <p className="inline-flex items-center gap-2 font-bold">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor:
                  st.kind === "hampir_habis"
                    ? "#F87171"
                    : st.kind === "dimainkan"
                      ? "#38BDF8"
                      : st.kind === "dibooking"
                        ? "#FFD60A"
                        : "#34D399",
              }}
            />
            <span className="text-white">
              {st.kind === "hampir_habis"
                ? "Waktu hampir habis"
                : st.kind === "dimainkan"
                  ? "Sedang dimainkan"
                  : st.kind === "dibooking"
                    ? "Sudah dibooking"
                    : "Meja kosong"}
            </span>
          </p>

          {st.kind === "kosong" && (
            <div className="space-y-1 text-[#8B93A3]">
              <p>
                {st.nextBooking
                  ? `Booking berikutnya: ${formatTimeJkt(st.nextBooking.start_at)} WIB (${st.nextBooking.customer_name})`
                  : "Tidak ada booking tersisa hari ini."}
              </p>
              {st.station.price_per_hour && (
                <p className="font-mono text-white">
                  Tarif: {formatRupiah(st.station.price_per_hour)} / jam
                </p>
              )}
            </div>
          )}

          {b && (
            <div className="space-y-1 text-white">
              <p className="font-bold">{b.customer_name}</p>
              <p className="font-mono text-[11px] text-[#8B93A3]">
                Kode: {b.code} · {formatTimeJkt(b.start_at)}–{formatTimeJkt(b.end_at)} WIB
              </p>
              <p className="text-[11px]">
                Bayar:{" "}
                <strong className={b.payment_status === "paid" ? "text-[#34D399]" : "text-[#F87171]"}>
                  {b.payment_status === "paid" ? "Lunas" : "Belum bayar"}
                </strong>
                {b.amount_idr > 0 ? ` · ${formatRupiah(b.amount_idr)}` : ""}
              </p>
              {(st.kind === "dimainkan" || st.kind === "hampir_habis") && (
                <p className="font-mono text-xs font-extrabold text-[#FFD60A]">
                  Sisa waktu: {formatMinutesRemaining(getClampedRemainingMs(b.start_ms, b.end_ms, serverNowMs) + serverNowMs, serverNowMs)}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Empty station actions: walk-in, other slot, available games, mark broken */}
        {st.kind === "kosong" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <PressButton
                type="button"
                onClick={() => {
                  setSection("dashboard");
                  setActionMsg(`Pilih durasi & buat walk-in untuk ${st.station.name}.`);
                }}
                className="h-11 w-full rounded-full bg-[#CFE8FF] text-xs font-extrabold text-[#0B0F17]"
              >
                Mulai walk-in
              </PressButton>
              <PressButton
                type="button"
                onClick={() => setSection("booking")}
                className="h-10 w-full rounded-full bg-[#171E2C] text-xs font-bold text-white hover:bg-[#232A38]"
              >
                Booking jam lain
              </PressButton>
            </div>

            {games.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#8B93A3]">Game tersedia di meja ini</p>
                <div className="flex flex-wrap gap-2">
                  {games.slice(0, 6).map((g) => (
                    <div key={g.id} className="w-12" title={g.title}>
                      <div className="aspect-[3/4] overflow-hidden rounded-lg bg-[#171E2C]">
                        {g.cover_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={g.cover_url}
                            alt={g.title}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <Kosi size={22} mood="happy" />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setActionMsg(`Status "${st.station.name}" ditandai perlu pengecekan.`)}
              className="w-full cursor-pointer py-2 text-center text-xs font-bold text-[#F87171] hover:underline"
            >
              Tandai rusak
            </button>
          </div>
        )}

        {b && (
          <div className="space-y-2.5">
            {b.payment_status !== "paid" && (
              <button
                type="button"
                onClick={() => void handleBookingAction(b.id, "mark_paid")}
                className="w-full cursor-pointer rounded-xl bg-[#FFD60A] py-2.5 text-xs font-extrabold text-[#0B0F17]"
              >
                Terima Pembayaran
              </button>
            )}

            {b.status === "confirmed" && (
              <button
                type="button"
                onClick={() => void handleBookingAction(b.id, "checkin")}
                className="w-full cursor-pointer rounded-xl bg-[#38BDF8] py-2.5 text-xs font-extrabold text-[#0B0F17]"
              >
                Mulai Sesi (Check-in)
              </button>
            )}

            {(b.status === "checked_in" || b.status === "confirmed") && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleBookingAction(b.id, "extend", { extraMinutes: 30 })}
                  className="cursor-pointer rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 py-2 text-xs font-bold text-[#7FE3FF]"
                >
                  Perpanjang +30 mnt
                </button>
                <button
                  type="button"
                  onClick={() => void handleBookingAction(b.id, "extend", { extraMinutes: 60 })}
                  className="cursor-pointer rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/10 py-2 text-xs font-bold text-[#7FE3FF]"
                >
                  Perpanjang +1 jam
                </button>
              </div>
            )}

            {/* Move table */}
            <div className="space-y-2 rounded-xl border border-[#232A38] bg-[#0B0F17] p-3">
              <p className="text-[11px] font-bold text-slate-300">Pindah ke meja lain</p>
              <div className="flex gap-2">
                <select
                  value={moveTargetId}
                  onChange={(e) => setMoveTargetId(e.target.value)}
                  className="min-w-0 flex-1 rounded-lg border border-[#232A38] bg-[#121722] px-2.5 py-2 text-xs text-white"
                >
                  <option value="">Pilih meja...</option>
                  {otherStations.map((os) => (
                    <option key={os.id} value={os.id}>
                      {os.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!moveTargetId}
                  onClick={() =>
                    void handleBookingAction(b.id, "move", { targetStationId: moveTargetId })
                  }
                  className="cursor-pointer rounded-lg bg-white/15 px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                >
                  Pindah
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleBookingAction(b.id, "complete")}
              className="w-full cursor-pointer rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-xs font-extrabold text-rose-300"
            >
              Akhiri Sesi
            </button>
          </div>
        )}
      </div>
    );
  };

  const activeFoodCountTab = foodCounts.diterima + foodCounts.disiapkan + foodCounts.diantar;

  return (
    <AdminShell
      displayName={displayName}
      active={section}
      searchValue={adminSearch}
      onSearchChange={setAdminSearch}
      soundEnabled={soundEnabled}
      onToggleSound={() => setSoundEnabled((v) => !v)}
      badges={{
        dashboard: needActionItems.length,
        pesanan: activeFoodCountTab,
      }}
      notifications={needActionItems}
      favoriteGames={favoriteGames}
      onTogglePinGame={handleTogglePinGame}
      onSelectFavoriteGame={(gameId) => {
        const g = games.find((x) => x.id === gameId);
        setSection("denah");
        if (g) setActionMsg(`Menampilkan status meja untuk game "${g.title}".`);
      }}
      onSelect={(s) => {
        setSection(s);
        setActionMsg(null);
        if (s !== "denah") setSelectedStationId(null);
        if (s !== "dashboard") setSelectedBookingId(null);
        void loadData(s === "log" ? "logs" : "dashboard");
      }}
      onLogout={handleLogout}
      detailPanel={
        section === "denah" && selectedStationState
          ? renderStationDetailContent(selectedStationState)
          : section === "dashboard" && selectedBookingId
            ? (() => {
                const sb = bookings.find((x) => x.id === selectedBookingId);
                if (!sb) return undefined;
                return (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] font-bold text-[#38BDF8]">{sb.code}</p>
                        <h2 className="font-mono text-lg font-bold text-white">{sb.customer_name}</h2>
                        <p className="text-xs text-[#8B93A3]">
                          {sb.station_name} · {formatTimeJkt(sb.start_at)}–{formatTimeJkt(sb.end_at)} WIB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedBookingId(null)}
                        className="cursor-pointer rounded-lg bg-[#171E2C] px-2.5 py-1 text-xs font-bold text-[#8B93A3] hover:text-white"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="space-y-1.5 rounded-xl border border-[#232A38] bg-[#0B0F17] p-3 text-xs">
                      <p className="flex justify-between">
                        <span className="text-[#8B93A3]">WhatsApp</span>
                        <span className="font-mono text-white">{sb.customer_phone ?? "—"}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-[#8B93A3]">Pembayaran</span>
                        <span className={sb.payment_status === "paid" ? "font-bold text-[#34D399]" : "font-bold text-[#F87171]"}>
                          {sb.payment_status === "paid" ? "Lunas" : "Belum bayar"}
                        </span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-[#8B93A3]">Total</span>
                        <span className="font-mono font-bold text-white">{formatRupiah(sb.amount_idr)}</span>
                      </p>
                      <p className="flex justify-between">
                        <span className="text-[#8B93A3]">Status</span>
                        <span className="font-bold text-white">{sb.status}</span>
                      </p>
                    </div>
                    <div className="space-y-2">
                      {sb.payment_status !== "paid" && sb.status !== "cancelled" && (
                        <button
                          type="button"
                          onClick={() => void handleBookingAction(sb.id, "mark_paid")}
                          className="h-10 w-full cursor-pointer rounded-full bg-[#FFD60A] text-xs font-extrabold text-[#0B0F17]"
                        >
                          Terima bayar
                        </button>
                      )}
                      {sb.status === "confirmed" && sb.payment_status === "paid" && (
                        <button
                          type="button"
                          onClick={() => void handleBookingAction(sb.id, "checkin")}
                          className="h-10 w-full cursor-pointer rounded-full bg-[#CFE8FF] text-xs font-extrabold text-[#0B0F17]"
                        >
                          Check-in sekarang
                        </button>
                      )}
                      {(sb.status === "checked_in" || sb.status === "confirmed") && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => void handleBookingAction(sb.id, "extend", { extraMinutes: 30 })}
                            className="h-9 cursor-pointer rounded-full border border-[#232A38] bg-[#171E2C] text-xs font-bold text-[#CFE8FF]"
                          >
                            +30 mnt
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleBookingAction(sb.id, "extend", { extraMinutes: 60 })}
                            className="h-9 cursor-pointer rounded-full border border-[#232A38] bg-[#171E2C] text-xs font-bold text-[#CFE8FF]"
                          >
                            +1 jam
                          </button>
                        </div>
                      )}
                      {sb.status === "cancelled" && sb.payment_status === "paid" && (
                        <button
                          type="button"
                          onClick={() => void handleBookingAction(sb.id, "mark_refunded")}
                          className="h-10 w-full cursor-pointer rounded-full bg-[#34D399] text-xs font-extrabold text-[#0B0F17]"
                        >
                          Tandai dana dikembalikan
                        </button>
                      )}
                      {sb.status !== "cancelled" && sb.status !== "done" && (
                        <button
                          type="button"
                          onClick={() => setCancelTarget(sb)}
                          className="h-9 w-full cursor-pointer rounded-full border border-[#F87171]/35 bg-[#F87171]/10 text-xs font-bold text-[#F87171]"
                        >
                          Batalkan booking
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()
            : undefined
      }
    >
      {/* Confirm Payment Modal Popup */}
      <ConfirmPaymentModal
        open={Boolean(payTarget)}
        title={payTarget?.title ?? ""}
        amountIdr={payTarget?.amount ?? 0}
        methodLabel={payTarget?.methodLabel}
        busy={payBusy}
        onClose={() => setPayTarget(null)}
        onConfirm={async () => {
          if (!payTarget) return;
          setPayBusy(true);
          try {
            if (payTarget.kind === "booking") {
              await handleBookingAction(payTarget.id, "mark_paid");
            } else {
              const res = await fetch("/api/admin/food-orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  orderId: payTarget.code,
                  action: "mark_paid",
                  paymentMethod: "tunai",
                }),
              });
              const json = await res.json().catch(() => ({}));
              if (!res.ok || !json.ok) {
                setActionMsg(json.error ?? "Gagal menyimpan pembayaran.");
              } else {
                setActionMsg(`Pembayaran ${payTarget.code} dikonfirmasi LUNAS.`);
                await loadData("dashboard");
              }
            }
            setPayTarget(null);
          } finally {
            setPayBusy(false);
          }
        }}
      />

      {/* Cancel Reason Modal Popup (replaces window.prompt) */}
      <CancelReasonModal
        open={Boolean(cancelTarget)}
        bookingCode={cancelTarget?.code ?? ""}
        customerName={cancelTarget?.customer_name ?? ""}
        busy={cancelBusy}
        onClose={() => setCancelTarget(null)}
        onConfirm={async (reason, internalNote) => {
          if (!cancelTarget) return;
          setCancelBusy(true);
          try {
            await handleBookingAction(cancelTarget.id, "cancel", { reason, internalNote });
            setCancelTarget(null);
            setSelectedBookingId(null);
          } finally {
            setCancelBusy(false);
          }
        }}
      />

      {/* Offline notice (shown ONLY when disconnected — no "Live" dot) */}
      {realtimeDisconnected && (
        <div className="mb-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs font-bold text-amber-200">
          Koneksi realtime terputus — menyambung ulang... (cek berkala aktif)
        </div>
      )}

      {/* Minimal floating action toast (NO card/border banner) */}
      {actionMsg && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-20 left-1/2 z-[150] flex max-w-[90vw] -translate-x-1/2 items-center gap-3 rounded-full bg-[#171E2C] px-4 py-2.5 text-xs font-semibold text-white shadow-2xl md:bottom-6"
        >
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#38BDF8]" />
          <span className="truncate">{actionMsg}</span>
          <button
            type="button"
            onClick={() => setActionMsg(null)}
            className="shrink-0 cursor-pointer text-[11px] font-bold text-[#8B93A3] hover:text-white"
          >
            Tutup
          </button>
        </motion.div>
      )}

      {/* Full-screen Scan Result Overlay */}
      {scanResult && (
        <div
          className={`fixed inset-0 z-[200] flex flex-col items-center justify-center p-6 text-center ${
            scanResult.ok ? "bg-emerald-950/95" : "bg-rose-950/95"
          }`}
        >
          <div
            className={`mb-4 flex h-16 w-16 items-center justify-center rounded-full text-3xl font-black ${
              scanResult.ok
                ? "bg-emerald-400 text-[#0B0F17]"
                : "bg-rose-400 text-[#0B0F17]"
            }`}
          >
            {scanResult.ok ? "✓" : "✕"}
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white">
            {scanResult.ok ? "Berhasil" : "Ditolak"}
          </h2>
          <p className="mt-2 max-w-md text-sm font-medium text-white/90">
            {scanResult.message}
          </p>

          {(scanResult.customerName || scanResult.stationName || scanResult.bookingCode) && (
            <div className="mt-5 w-full max-w-sm space-y-1.5 rounded-2xl border border-white/15 bg-black/30 p-4 text-left text-xs">
              {scanResult.bookingCode && (
                <p className="flex justify-between">
                  <span className="text-white/60">Kode</span>
                  <span className="font-mono font-bold text-[#FFD60A]">{scanResult.bookingCode}</span>
                </p>
              )}
              {scanResult.customerName && (
                <p className="flex justify-between">
                  <span className="text-white/60">Nama</span>
                  <span className="font-bold text-white">{scanResult.customerName}</span>
                </p>
              )}
              {scanResult.stationName && (
                <p className="flex justify-between">
                  <span className="text-white/60">Meja</span>
                  <span className="font-bold text-white">{scanResult.stationName}</span>
                </p>
              )}
              {scanResult.startAt && (
                <p className="flex justify-between">
                  <span className="text-white/60">Jadwal</span>
                  <span className="font-mono text-white">
                    {formatShortDate(scanResult.startAt)} · {formatTimeJkt(scanResult.startAt)}–{formatTimeJkt(scanResult.endAt)} WIB
                  </span>
                </p>
              )}
              {scanResult.paymentStatus && (
                <p className="flex justify-between">
                  <span className="text-white/60">Pembayaran</span>
                  <span
                    className={`font-bold ${
                      scanResult.paymentStatus === "paid" ? "text-emerald-300" : "text-amber-300"
                    }`}
                  >
                    {scanResult.paymentStatus === "paid" ? "Lunas" : "Belum bayar"}
                  </span>
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {scanResult.unpaid && scanResult.bookingId && (
              <button
                type="button"
                onClick={async () => {
                  const ok = await handleBookingAction(scanResult.bookingId!, "mark_paid");
                  if (ok) setScanResult(null);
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

      {/* Mobile bottom sheet for Denah detail */}
      {section === "denah" && selectedStationState && (
        <div
          className="fixed inset-0 z-[70] flex items-end bg-black/70 xl:hidden"
          onClick={() => setSelectedStationId(null)}
        >
          <div
            className="max-h-[82dvh] w-full overflow-y-auto rounded-t-3xl border-t border-[#232A38] bg-[#121722] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />
            {renderStationDetailContent(selectedStationState)}
          </div>
        </div>
      )}

      {/* Mobile bottom sheet for Hari Ini booking detail */}
      {section === "dashboard" &&
        selectedBookingId &&
        (() => {
          const sb = bookings.find((x) => x.id === selectedBookingId);
          if (!sb) return null;
          return (
            <div
              className="fixed inset-0 z-[70] flex items-end bg-black/70 xl:hidden"
              onClick={() => setSelectedBookingId(null)}
            >
              <div
                className="max-h-[82dvh] w-full space-y-4 overflow-y-auto rounded-t-3xl border-t border-[#232A38] bg-[#121722] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mx-auto mb-1 h-1 w-10 rounded-full bg-white/15" />
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-[11px] font-bold text-[#38BDF8]">{sb.code}</p>
                    <h2 className="font-mono text-lg font-bold text-white">{sb.customer_name}</h2>
                    <p className="text-xs text-[#8B93A3]">
                      {sb.station_name} · {formatTimeJkt(sb.start_at)}–{formatTimeJkt(sb.end_at)} WIB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedBookingId(null)}
                    className="rounded-lg bg-[#171E2C] px-2.5 py-1 text-xs font-bold text-[#8B93A3]"
                  >
                    Tutup
                  </button>
                </div>
                <div className="space-y-2">
                  {sb.payment_status !== "paid" && sb.status !== "cancelled" && (
                    <button
                      type="button"
                      onClick={() => void handleBookingAction(sb.id, "mark_paid")}
                      className="h-11 w-full rounded-full bg-[#FFD60A] text-xs font-extrabold text-[#0B0F17]"
                    >
                      Terima bayar
                    </button>
                  )}
                  {sb.status === "confirmed" && sb.payment_status === "paid" && (
                    <button
                      type="button"
                      onClick={() => void handleBookingAction(sb.id, "checkin")}
                      className="h-11 w-full rounded-full bg-[#CFE8FF] text-xs font-extrabold text-[#0B0F17]"
                    >
                      Check-in sekarang
                    </button>
                  )}
                  {sb.status !== "cancelled" && sb.status !== "done" && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(sb)}
                      className="h-10 w-full rounded-full border border-[#F87171]/35 bg-[#F87171]/10 text-xs font-bold text-[#F87171]"
                    >
                      Batalkan booking
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      {/* 1. HARI INI (1:1 Reference Structure: Title + Pill Filters -> Folder 3 -> Booking Grid 4/row) */}
      {section === "dashboard" &&
        (() => {
          const baseDateStr = todayJkt || getDateJkt(serverNowMs);
          const baseMs = Date.parse(`${baseDateStr}T12:00:00+07:00`);
          const targetDateKey = getDateJkt(baseMs + dashDayOffset * 86400000);
          const dayLabels = ["Hari ini", "Besok", "Lusa", "+3 Hari"];

          const foodBookingCodes = new Set(
            foodOrders
              .filter((f) => f.status !== "sampai" && f.status !== "cancelled" && f.booking_code)
              .map((f) => String(f.booking_code).toUpperCase())
          );

          const filteredDashBookings = bookings
            .filter((b) => {
              if (b.status === "cancelled" || b.status === "done" || b.status === "no_show") return false;
              const bDate = getDateJkt(b.start_at || b.created_at);
              if (bDate !== targetDateKey) return false;
              if (dashZoneFilter !== "all") {
                const st = stations.find((x) => x.id === b.station_id);
                if (getStationGroup(String(st?.name ?? b.station_name ?? ""), st?.type) !== dashZoneFilter) {
                  return false;
                }
              }
              if (dashStatusFilter === "playing" && b.status !== "checked_in") return false;
              if (dashStatusFilter === "upcoming" && b.status === "checked_in") return false;
              if (dashStatusFilter === "unpaid" && b.payment_status === "paid") return false;
              if (dashPayFilter === "paid" && b.payment_status !== "paid") return false;
              if (dashPayFilter === "unpaid" && b.payment_status === "paid") return false;
              const q = adminSearch.trim().toLowerCase();
              if (q) {
                const hay = `${b.customer_name} ${b.code} ${b.station_name ?? ""} ${b.customer_phone ?? ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
              }
              return true;
            })
            .sort((a, b) => a.start_ms - b.start_ms);

          const zoneCovers: Record<ZoneKey, string> = {
            "VIP Room": "/covers/gta-vi.webp",
            PS4: "/covers/gta-v.webp",
            "Meja Board": "/covers/catan.webp",
          };

          const yKey = getDateJkt(baseMs - 86400000);
          const revYesterday =
            bookings
              .filter((b) => b.payment_status === "paid" && getDateJkt(b.start_at || b.created_at) === yKey)
              .reduce((s, b) => s + b.amount_idr, 0) +
            foodOrders
              .filter((f) => f.payment_status === "paid" && getDateJkt(f.created_at) === yKey)
              .reduce((s, f) => s + f.total_idr, 0);
          const hourlyHours = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
          const hourlyData = hourlyHours.map((h) => {
            const ps = bookings
              .filter((b) => b.payment_status === "paid" && getDateJkt(b.start_at || b.created_at) === baseDateStr)
              .filter((b) => b.start_at && Number(formatTimeJkt(b.start_at).slice(0, 2)) === h)
              .reduce((s, b) => s + b.amount_idr, 0);
            const fd = foodOrders
              .filter((f) => f.payment_status === "paid" && getDateJkt(f.created_at) === baseDateStr)
              .filter((f) => Number(formatTimeJkt(f.created_at).slice(0, 2)) === h)
              .reduce((s, f) => s + f.total_idr, 0);
            return { label: `${String(h).padStart(2, "0")}`, total: ps + fd };
          });
          const unpaidCnt =
            bookings.filter((b) => b.payment_status !== "paid" && b.status !== "cancelled" && b.status !== "done").length +
            foodOrders.filter((f) => f.payment_status !== "paid" && f.status !== "cancelled").length;

          const zoneColors: Record<ZoneKey, { body: string; tab: string }> = {
            "VIP Room": { body: "#2A2142", tab: "#3A2E5C" },
            PS4: { body: "#14283A", tab: "#1E3A55" },
            "Meja Board": { body: "#33290F", tab: "#4A3B12" },
          };

          const mobileZones: MobileZoneSummary[] = groupedStations.map((group) => ({
            zone: group.title,
            occupied: group.items.filter((s) => s.kind === "dimainkan" || s.kind === "hampir_habis").length,
            total: group.items.length,
            body: zoneColors[group.title].body,
            tab: zoneColors[group.title].tab,
          }));

          const mobileBookings = filteredDashBookings.map((b) => {
            const st = stations.find((x) => x.id === b.station_id);
            const zone = getStationGroup(String(st?.name ?? b.station_name ?? ""), st?.type);
            return {
              ...b,
              cover_url: zoneCovers[zone],
            };
          });

          return (
            <>
              {/* Mobile iOS HIG "Hari Ini" View (< 768px) */}
              <AdminMobileToday
                revenueToday={stats.psRevenueToday + stats.foodRevenueToday}
                revenueYesterday={revYesterday}
                occupied={playingNow.length}
                totalStations={stats.totalStations}
                todayBookingsCount={stats.todayBookingsCount}
                unpaidCount={unpaidCnt}
                hourlyData={hourlyData}
                dayOffset={dashDayOffset}
                onChangeDayOffset={setDashDayOffset}
                statusFilter={dashStatusFilter}
                onChangeStatusFilter={setDashStatusFilter}
                zoneFilter={dashZoneFilter}
                onChangeZoneFilter={setDashZoneFilter}
                payFilter={dashPayFilter}
                onChangePayFilter={setDashPayFilter}
                needActions={needActionItems.map((i) => ({
                  id: i.id,
                  title: i.title,
                  subtitle: i.subtitle,
                  cta: i.cta,
                  onClick: i.onClick,
                }))}
                zones={mobileZones}
                bookings={mobileBookings}
                serverNowMs={serverNowMs}
                onOpenBooking={(b) => setSelectedBookingId(b.id)}
                onQuickAction={(b) => {
                  const raw = bookings.find((x) => x.id === b.id);
                  if (!raw) return;
                  if (raw.payment_status !== "paid") {
                    setPayTarget({
                      kind: "booking",
                      id: raw.id,
                      code: raw.code,
                      title: `${raw.customer_name} · ${raw.station_name ?? "Meja"}`,
                      amount: raw.amount_idr,
                    });
                  } else if (raw.status === "confirmed") {
                    void handleBookingAction(raw.id, "checkin");
                  } else {
                    setSelectedBookingId(raw.id);
                  }
                }}
              />

              {/* PC "Hari Ini" View (unchanged >= 768px) */}
              <div className="hidden space-y-7 md:block">
              {/* Row 1: Page title + Pill filters */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-[28px] font-bold leading-tight text-white">
                  Hari Ini
                </h1>
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1 md:overflow-visible">
                  <FilterPillDropdown
                    label="Status"
                    value={dashStatusFilter}
                    defaultValue="all"
                    onChange={setDashStatusFilter}
                    options={[
                      { value: "all", label: "Semua" },
                      { value: "playing", label: "Sedang main" },
                      { value: "upcoming", label: "Akan datang" },
                      { value: "unpaid", label: "Perlu tindakan" },
                    ]}
                  />

                  <FilterPillDropdown
                    label="Zona"
                    value={dashZoneFilter}
                    defaultValue="all"
                    onChange={(v) => setDashZoneFilter(v as ZoneKey | "all")}
                    options={[
                      { value: "all", label: "Semua" },
                      { value: "VIP Room", label: "VIP Room" },
                      { value: "PS4", label: "PS4" },
                      { value: "Meja Board", label: "Meja Board" },
                    ]}
                  />

                  <FilterPillDropdown
                    label="Tanggal"
                    value={dashDayOffset}
                    defaultValue={0}
                    onChange={setDashDayOffset}
                    options={dayLabels.map((lbl, idx) => ({ value: idx, label: lbl }))}
                  />

                  <FilterPillDropdown
                    label="Bayar"
                    value={dashPayFilter}
                    defaultValue="all"
                    onChange={setDashPayFilter}
                    options={[
                      { value: "all", label: "Semua" },
                      { value: "paid", label: "Lunas" },
                      { value: "unpaid", label: "Belum bayar" },
                    ]}
                  />

                  {(dashStatusFilter !== "all" ||
                    dashZoneFilter !== "all" ||
                    dashDayOffset !== 0 ||
                    dashPayFilter !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setDashStatusFilter("all");
                        setDashZoneFilter("all");
                        setDashDayOffset(0);
                        setDashPayFilter("all");
                      }}
                      className="inline-flex h-[36px] shrink-0 cursor-pointer items-center rounded-full px-3 text-xs font-bold text-[#F87171] transition-opacity hover:opacity-85 active:scale-[0.96]"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

                <AdminTodaySummary
                  revenueToday={stats.psRevenueToday + stats.foodRevenueToday}
                  revenueYesterday={revYesterday}
                  occupied={playingNow.length}
                  totalStations={stats.totalStations}
                  todayBookingsCount={stats.todayBookingsCount}
                  activeFoodCount={activeFoodCountTab}
                  unpaidCount={unpaidCnt}
                  hourlyData={hourlyData}
                  onClickUnpaid={() => setDashPayFilter("unpaid")}
                />

              {/* Row 2: Folders (3 SVG curved-tab folders + 1 dashed "Walk-in baru") */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-bold text-white">Folder</h2>
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#171E2C] px-1.5 font-mono text-[11px] font-bold text-[#8B93A3]">
                    3
                  </span>
                </div>

                <div className="no-scrollbar flex items-stretch gap-4 overflow-x-auto pt-6 pb-2">
                  {groupedStations.map((group) => {
                    const occupiedItems = group.items.filter(
                      (s) => s.kind === "dimainkan" || s.kind === "hampir_habis"
                    );
                    const avatars = occupiedItems
                      .map((s) => s.activeBooking?.customer_name ?? "")
                      .filter(Boolean);
                    return (
                      <ZoneFolderCard
                        key={group.title}
                        zone={group.title}
                        occupied={occupiedItems.length}
                        total={group.items.length}
                        avatars={avatars}
                        active={dashZoneFilter === group.title}
                        onClick={() =>
                          setDashZoneFilter((prev) =>
                            prev === group.title ? "all" : group.title
                          )
                        }
                      />
                    );
                  })}
                </div>
              </section>

              {/* Row 3: Bookings (4 cards/row, 208x155px notched SVG cards) */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-[18px] font-bold text-white">Booking</h2>
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#171E2C] px-1.5 font-mono text-[11px] font-bold text-[#8B93A3]">
                    {filteredDashBookings.length}
                  </span>
                </div>

                {filteredDashBookings.length === 0 ? (
                  <div className="flex h-[155px] max-w-[230px] flex-col items-center justify-center rounded-[18px] border border-dashed border-[#232A38] bg-[#121722]/40 p-4 text-center">
                    <p className="text-xs font-bold text-[#8B93A3]">Belum ada booking</p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {filteredDashBookings.map((b) => {
                      const st = stations.find((x) => x.id === b.station_id);
                      const zone = getStationGroup(String(st?.name ?? b.station_name ?? ""), st?.type);
                      const isPlaying = b.status === "checked_in" && b.end_ms > serverNowMs;
                      const isPaid = b.payment_status === "paid";
                      const isLate = !isPlaying && b.start_ms < serverNowMs - 15 * 60 * 1000 && b.end_ms > serverNowMs;

                      const statusLabel = isPlaying
                        ? "Sedang main"
                        : isLate
                          ? "Terlambat"
                          : isPaid
                            ? "Lunas"
                            : "Belum bayar";
                      const statusColor: "blue" | "yellow" | "green" | "red" = isPlaying
                        ? "blue"
                        : isLate || !isPaid
                          ? "red"
                          : "green";

                      return (
                        <BookingNotchCard
                          key={b.id}
                          timeLabel={`${formatTimeJkt(b.start_at)}-${formatTimeJkt(b.end_at)}`}
                          statusLabel={statusLabel}
                          statusColor={statusColor}
                          customerName={b.customer_name || "Tamu"}
                          stationName={b.station_name || "Meja"}
                          isPaid={isPaid}
                          amountIdr={b.amount_idr}
                          hasFood={foodBookingCodes.has(b.code.toUpperCase())}
                          coverSrc={zoneCovers[zone]}
                          onClick={() => setSelectedBookingId(b.id)}
                          onMenuClick={() => setSelectedBookingId(b.id)}
                        />
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Row 4: Flat side-by-side "Perlu tindakan" & "Aktivitas terbaru" (NO cards, NO borders) */}
              <div className="grid grid-cols-1 gap-8 border-t border-[#232A38] pt-6 lg:grid-cols-2">
                <section>
                  <div className="mb-3 flex items-center gap-2">
                    <h2 className="text-[18px] font-bold text-white">Perlu tindakan</h2>
                    <span className="font-mono text-xs font-bold text-[#F87171]">
                      {needActionItems.length}
                    </span>
                  </div>
                  {needActionItems.length === 0 ? (
                    <p className="py-4 text-xs text-[#8B93A3]">Tidak ada yang perlu dikerjakan.</p>
                  ) : (
                    <div className="divide-y divide-[#232A38]">
                      {needActionItems.slice(0, 6).map((item) => (
                        <div key={item.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-white">{item.title}</p>
                            <p className="text-[11px] text-[#8B93A3]">{item.subtitle}</p>
                          </div>
                          <button
                            type="button"
                            onClick={item.onClick}
                            className="shrink-0 cursor-pointer rounded-full bg-[#FFD60A] px-3.5 py-1.5 text-[11px] font-extrabold text-[#0B0F17]"
                          >
                            {item.cta}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section>
                  <h2 className="mb-3 text-[18px] font-bold text-white">Aktivitas terbaru</h2>
                  {auditLogs.length === 0 ? (
                    <p className="py-4 text-xs text-[#8B93A3]">
                      Belum ada aktivitas baru. Buka Log Aktivitas untuk memuat riwayat.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#232A38]">
                      {auditLogs.slice(0, 6).map((l) => (
                        <div key={l.id} className="flex items-center justify-between gap-3 py-3 text-xs">
                          <span className="truncate text-slate-200">
                            <strong className="text-[#38BDF8]">{l.action}</strong> · {l.entity} {l.entity_id ?? ""}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-[#8B93A3]">
                            {formatTimeJkt(l.created_at)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
            </>
          );
        })()}

      {/* 2. JADWAL (Apple-clean horizontal timeline, empty rows blank, SEKARANG line) */}
      {section === "denah" && (
        <motion.div
          key="jadwal-timeline"
          variants={adminPageVariants}
          initial="initial"
          animate="animate"
        >
          <AdminTimelineSchedule
            stations={stations}
            bookings={bookings}
            serverNowMs={serverNowMs}
            todayJkt={todayJkt}
            selectedStationId={selectedStationId}
            onSelectStation={setSelectedStationId}
          />
        </motion.div>
      )}

      {/* 3. PESANAN TAL.FOOD (Status tabs with counts + big next-step CTA) */}
      {section === "pesanan" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-extrabold">Pesanan Tal.Food</h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className="cursor-pointer rounded-xl border border-[#232A38] bg-[#121722] px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/5"
              >
                {soundEnabled ? "Bunyi: Nyala" : "Bunyi: Mati"}
              </button>
              <button
                type="button"
                onClick={() => void loadData("dashboard")}
                className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#232A38] bg-[#121722] px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/5"
              >
                <IconRefresh size={14} className={refreshing ? "animate-spin" : ""} />
                <span>Segarkan</span>
              </button>
            </div>
          </div>

          {/* Status tabs (flat underline, zero wrapping card) */}
          <div className="flex flex-wrap items-center gap-6 border-b border-[#232A38]">
            {FOOD_TABS.map((t) => {
              const activeTab = foodTab === t.key;
              const cnt = foodCounts[t.key];
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setFoodTab(t.key)}
                  className={`relative flex cursor-pointer items-center gap-2 pb-3 text-sm font-bold transition-colors ${
                    activeTab ? "text-white" : "text-[#8B93A3] hover:text-white"
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="font-mono text-xs text-[#8B93A3]">{cnt}</span>
                  {activeTab && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#FFD60A]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Flat row list per order (NO cards, NO nested boxes) */}
          {(() => {
            const tabMeta = FOOD_TABS.find((t) => t.key === foodTab)!;
            const visible = flatFoodEntries.filter(({ shop }) => shop.status === foodTab);
            if (visible.length === 0) {
              return (
                <p className="py-12 text-center text-sm text-[#8B93A3]">
                  Tidak ada pesanan di status <strong className="text-white">{tabMeta.label}</strong>.
                </p>
              );
            }
            return (
              <div className="divide-y divide-[#232A38]">
                {visible.map(({ order, shop }) => {
                  const isPaid = order.payment_status === "paid";
                  const orderAmt = shop.subtotal || order.total_idr;
                  const cleanNote =
                    shop.note ||
                    (order.note && !/^Booking:/i.test(order.note) ? order.note : "");
                  return (
                    <div
                      key={`${order.code}-${shop.shopId}`}
                      className="flex flex-col justify-between gap-4 py-4 md:flex-row md:items-center"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <span className="font-display text-lg font-bold text-white">
                            {order.station_name ?? "Meja"}
                          </span>
                          <span className="text-xs font-semibold text-[#38BDF8]">
                            {shop.shopName}
                          </span>
                          <span className="font-mono text-[11px] text-[#8B93A3]">
                            {order.code} · {formatWaitingDuration(order.created_at, serverNowMs)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200">
                          {(shop.items ?? [])
                            .map((it) => `${it.qty ?? 1}× ${it.name}`)
                            .join(", ") || "Rincian item tidak tercatat."}
                        </p>
                        {cleanNote && (
                          <p className="text-[11px] text-[#FFD60A]">
                            Catatan: {cleanNote}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 md:justify-end">
                        <div className="text-left md:text-right">
                          <p className="font-mono text-sm font-bold text-white">
                            {formatRupiah(orderAmt)}
                          </p>
                          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: isPaid ? "#34D399" : "#F87171" }}
                            />
                            <span style={{ color: isPaid ? "#34D399" : "#F87171" }}>
                              {isPaid ? "Lunas" : "Belum bayar"}
                            </span>
                          </p>
                        </div>

                        {!isPaid && (
                          <button
                            type="button"
                            onClick={() =>
                              setPayTarget({
                                kind: "food",
                                id: order.id,
                                code: order.code,
                                title: `${shop.shopName} · ${order.station_name ?? "Meja"} (${order.code})`,
                                amount: orderAmt,
                                methodLabel: order.payment_label ?? "tunai",
                              })
                            }
                            className="h-10 cursor-pointer rounded-full bg-[#FFD60A] px-4 text-xs font-extrabold text-[#0B0F17]"
                          >
                            Terima pembayaran {formatRupiah(orderAmt)}
                          </button>
                        )}

                        {tabMeta.next && tabMeta.cta && (
                          <button
                            type="button"
                            onClick={() =>
                              void handleFoodStatus(order.code, shop.shopId, tabMeta.next!)
                            }
                            className="h-10 cursor-pointer rounded-full bg-[#CFE8FF] px-4 text-xs font-extrabold text-[#0B0F17]"
                          >
                            {tabMeta.cta}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* 4. SCAN QR (3 methods: Camera, Upload Photo, Manual) */}
      {section === "scan" && (
        <div className="mx-auto max-w-lg space-y-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold">Scan QR / Check-In</h1>
            <p className="text-xs text-slate-400">
              Pilih kamera langsung, upload foto QR, atau ketik kode booking / Order ID.
            </p>
          </div>
          <AdminQrScanner onSubmitCode={handleScanCode} busy={scanBusy} />
        </div>
      )}

      {/* 5. BOOKING */}
      {section === "booking" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="font-display text-2xl font-extrabold">Daftar Booking</h1>
            <div className="flex flex-wrap gap-2">
              <input
                type="search"
                value={bookingQuery}
                onChange={(e) => setBookingQuery(e.target.value)}
                placeholder="Cari nama / WA / meja / kode..."
                className="rounded-xl border border-[#232A38] bg-[#121722] px-3 py-2 text-xs text-white outline-none focus:border-[#38BDF8]"
              />
              <select
                value={bookingStatusFilter}
                onChange={(e) => setBookingStatusFilter(e.target.value)}
                className="rounded-xl border border-[#232A38] bg-[#121722] px-3 py-2 text-xs text-white"
              >
                <option value="all">Semua status</option>
                <option value="pending">Menunggu bayar</option>
                <option value="confirmed">Terkonfirmasi</option>
                <option value="checked_in">Sedang main</option>
                <option value="done">Selesai</option>
                <option value="no_show">Tidak datang</option>
                <option value="cancelled">Dibatalkan</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#232A38] bg-[#121722]">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-[#232A38] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="p-3">Kode</th>
                  <th className="p-3">Pelanggan</th>
                  <th className="p-3">Meja</th>
                  <th className="p-3">Jadwal (WIB)</th>
                  <th className="p-3">Total</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredBookings.map((b) => (
                  <tr key={b.id}>
                    <td className="p-3 font-mono font-bold text-[#38BDF8]">{b.code}</td>
                    <td className="p-3">
                      <p className="font-bold text-white">{b.customer_name}</p>
                      <p className="text-[11px] text-slate-400">{b.customer_phone ?? "—"}</p>
                    </td>
                    <td className="p-3 font-semibold text-slate-200">{b.station_name}</td>
                    <td className="p-3 font-mono text-[11px] text-slate-300">
                      {b.start_at
                        ? `${formatShortDate(b.start_at)} · ${formatTimeJkt(b.start_at)}–${formatTimeJkt(b.end_at)}`
                        : "—"}
                    </td>
                    <td className="p-3 font-mono font-bold text-white">
                      {formatRupiah(b.amount_idr)}
                    </td>
                    <td className="p-3">
                      {(() => {
                        const meta = getBookingDisplayStatus(b, serverNowMs);
                        return (
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-200">
                            {meta.label} · {b.payment_status === "paid" ? "Lunas" : "Belum bayar"}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1.5">
                        {b.payment_status !== "paid" && b.status !== "cancelled" && (
                          <button
                            type="button"
                            onClick={() => void handleBookingAction(b.id, "mark_paid")}
                            className="cursor-pointer rounded-lg bg-[#FFD60A] px-2.5 py-1 text-[10px] font-extrabold text-[#0B0F17]"
                          >
                            Lunas
                          </button>
                        )}
                        {b.status === "confirmed" && b.payment_status === "paid" && (
                          <button
                            type="button"
                            onClick={() => void handleBookingAction(b.id, "checkin")}
                            className="cursor-pointer rounded-lg bg-emerald-400 px-2.5 py-1 text-[10px] font-extrabold text-[#0B0F17]"
                          >
                            Check-in
                          </button>
                        )}
                        {b.status !== "cancelled" && b.status !== "done" && b.status !== "no_show" && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(b)}
                            className="cursor-pointer rounded-lg bg-[#F87171]/15 px-2.5 py-1 text-[10px] font-bold text-[#F87171]"
                          >
                            Batal
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 6. GAME (6 cols PC, 3 cols HP, real WebP covers, edit/add/hide sheets) */}
      {section === "game" && (
        <motion.div
          key="katalog-game"
          variants={adminPageVariants}
          initial="initial"
          animate="animate"
        >
          <AdminGameCatalog
            games={games}
            onSaveNotice={(msg) => setActionMsg(msg)}
          />
        </motion.div>
      )}

      {/* 7. PAKET & JAM BUKA */}
      {section === "pengaturan" && (
        <div className="max-w-lg space-y-4 rounded-2xl border border-[#232A38] bg-[#121722] p-5">
          <div className="flex items-center justify-between gap-2">
            <h1 className="font-display text-xl font-extrabold">Paket &amp; Jam Buka</h1>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
              Hanya baca
            </span>
          </div>
          <div className="space-y-2 text-xs text-slate-300">
            <p className="flex justify-between rounded-xl bg-[#0B0F17] p-3">
              <span>Senin – Jumat</span>
              <strong className="font-mono text-white">10.20 – 21.00 WIB</strong>
            </p>
            <p className="flex justify-between rounded-xl bg-[#0B0F17] p-3">
              <span>Sabtu – Minggu</span>
              <strong className="font-mono text-white">14.00 – 00.00 WIB</strong>
            </p>
            <p className="flex justify-between rounded-xl bg-[#0B0F17] p-3">
              <span>Zona waktu server</span>
              <strong className="font-mono text-[#38BDF8]">Asia/Jakarta</strong>
            </p>
          </div>
        </div>
      )}

      {/* 8. PELANGGAN (flat hairline list, no card) */}
      {section === "pelanggan" && (
        <div className="space-y-4">
          <h1 className="font-display text-[28px] font-bold">Riwayat Pelanggan</h1>
          <div className="divide-y divide-[#232A38] border-t border-[#232A38] text-xs">
            {bookings.slice(0, 40).map((b) => {
              const meta = getBookingDisplayStatus(b, serverNowMs);
              return (
                <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                  <span>
                    <strong className="text-white">{b.customer_name}</strong> ·{" "}
                    <span className="font-mono text-[#8B93A3]">{b.customer_phone ?? "—"}</span>
                  </span>
                  <span className="inline-flex items-center gap-2 font-mono">
                    <span className="text-[#38BDF8]">{b.code}</span>
                    <span className="inline-flex items-center gap-1 font-sans font-semibold text-slate-300">
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            meta.color === "green"
                              ? "#34D399"
                              : meta.color === "blue"
                                ? "#38BDF8"
                                : meta.color === "red"
                                  ? "#F87171"
                                  : "#FFD60A",
                        }}
                      />
                      {meta.label}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 9. LAPORAN (Recharts, card-less, border-less) */}
      {section === "laporan" && (
        <AdminReportView
          bookings={bookings}
          foodOrders={foodOrders}
          todayJkt={todayJkt}
        />
      )}

      {/* 10. LOG AKTIVITAS (flat hairline list, no card) */}
      {section === "log" && (
        <div className="space-y-4">
          <h1 className="font-display text-[28px] font-bold">Log Aktivitas</h1>
          <div className="divide-y divide-[#232A38] border-t border-[#232A38] text-xs">
            {auditLogs.map((l) => (
              <div key={l.id} className="flex flex-wrap justify-between gap-2 py-3.5">
                <span>
                  <strong className="text-[#FFD60A]">{l.actor_role}</strong> · {l.action} ({l.entity}{" "}
                  {l.entity_id ?? ""})
                </span>
                <span className="font-mono text-[#8B93A3]">
                  {new Date(l.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
                </span>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <p className="py-8 text-center text-[#8B93A3]">Belum ada log tercatat.</p>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
