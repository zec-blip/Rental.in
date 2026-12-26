export type NormalizedFoodStatus =
  | "diterima"
  | "disiapkan"
  | "diantar"
  | "sampai"
  | "cancelled";

export const SHOP_NAME_MAP: Record<string, string> = {
  "official-rentalin": "Official Rental.in",
  "warung-bu-is": "Warung Bu Is",
  "dapur-mas-jo": "Dapur Mas Jo",
  "kedai-senja": "Kedai Senja",
  "ayam-geprek-bara": "Ayam Geprek Bara",
  "es-teh-pojok": "Es Teh Pojok",
  "roti-bakar-88": "Roti Bakar 88",
};

export interface ParsedRange {
  startIso: string;
  endIso: string;
  startMs: number;
  endMs: number;
}

/**
 * Normalize Postgres timestamptz strings into strict ISO-8601 so Date.parse() never returns NaN.
 * Example: "2026-12-26 14:00:00+00" -> "2026-12-26T14:00:00+00:00"
 */
export function normalizePgTimestamp(raw: string): string {
  return raw
    .trim()
    .replace(" ", "T")
    .replace(/([+-]\d{2})$/, "$1:00");
}

/**
 * Parse Postgres tstzrange string like:
 * ["2026-12-26 13:00:00+00","2026-12-26 16:00:00+00")
 */
export function parseDuring(raw: unknown): ParsedRange | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const match = raw.match(/[\[(]"?([^",]+)"?\s*,\s*"?([^"\])]+)"?[\])]/);
  if (!match) return null;
  const a = normalizePgTimestamp(match[1]);
  const b = normalizePgTimestamp(match[2]);
  const startMs = Date.parse(a);
  const endMs = Date.parse(b);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
  return {
    startIso: new Date(startMs).toISOString(),
    endIso: new Date(endMs).toISOString(),
    startMs,
    endMs,
  };
}

export type BookingDisplayStatus = {
  key: "playing" | "upcoming" | "late" | "unpaid" | "done" | "cancelled" | "no_show" | "expired";
  label: string;
  color: "blue" | "yellow" | "green" | "red";
};

/**
 * Single source of truth for booking display status (Indonesian, zero raw DB strings).
 */
export function getBookingDisplayStatus(
  booking: {
    status: string;
    payment_status?: string;
    start_ms: number;
    end_ms: number;
  },
  nowMs: number = Date.now()
): BookingDisplayStatus {
  const s = booking.status;
  if (s === "cancelled") return { key: "cancelled", label: "Batal", color: "red" };
  if (s === "no_show") return { key: "no_show", label: "Tidak datang", color: "red" };
  if (s === "done") return { key: "done", label: "Selesai", color: "green" };

  if (s === "checked_in") {
    if (booking.end_ms > 0 && booking.end_ms <= nowMs) {
      return { key: "done", label: "Waktu habis", color: "yellow" };
    }
    return { key: "playing", label: "Sedang main", color: "blue" };
  }

  if (booking.end_ms > 0 && booking.end_ms <= nowMs) {
    return { key: "expired", label: "Kedaluwarsa", color: "red" };
  }
  if (booking.start_ms > 0 && booking.start_ms < nowMs - 15 * 60 * 1000) {
    return { key: "late", label: "Terlambat", color: "red" };
  }
  if (booking.payment_status !== "paid") {
    return { key: "unpaid", label: "Belum bayar", color: "red" };
  }
  return { key: "upcoming", label: "Akan datang", color: "yellow" };
}

/**
 * Remaining playing time strictly clamped to [0, totalDurationMs] so early check-in never exceeds package duration.
 */
export function getClampedRemainingMs(startMs: number, endMs: number, nowMs: number = Date.now()): number {
  const totalMs = Math.max(0, endMs - startMs);
  return Math.min(totalMs, Math.max(0, endMs - nowMs));
}

export function formatPgRange(startMs: number, endMs: number): string {
  return `[${new Date(startMs).toISOString()},${new Date(endMs).toISOString()})`;
}

export function getTodayJkt(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(now);
}

export function getDateJkt(isoOrMs: string | number | null | undefined): string {
  if (!isoOrMs) return "";
  const d = new Date(isoOrMs);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function formatTimeJkt(isoOrMs: string | number | null | undefined): string {
  if (!isoOrMs) return "—";
  const d = new Date(isoOrMs);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(d)
    .replace(":", ".");
}

export function formatMinutesRemaining(endMs: number, nowMs: number = Date.now()): string {
  const diffMin = Math.max(0, Math.round((endMs - nowMs) / 60000));
  if (diffMin >= 60) {
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    return m > 0 ? `${h} jam ${m} mnt` : `${h} jam`;
  }
  return `${diffMin} mnt`;
}

export function formatWaitingDuration(createdIso: string, nowMs: number = Date.now()): string {
  const createdMs = Date.parse(createdIso);
  if (!Number.isFinite(createdMs)) return "—";
  const mins = Math.max(0, Math.floor((nowMs - createdMs) / 60000));
  if (mins < 1) return "Baru saja";
  if (mins < 60) return `${mins} mnt lalu`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} jam ${m} mnt lalu` : `${h} jam lalu`;
}

export function normalizeFoodStatus(raw: unknown): NormalizedFoodStatus {
  const s = String(raw ?? "").toLowerCase().trim();
  if (s === "disiapkan" || s === "preparing") return "disiapkan";
  if (s === "diantar" || s === "delivering" || s === "ready") return "diantar";
  if (s === "sampai" || s === "delivered" || s === "completed" || s === "done") return "sampai";
  if (s === "cancelled" || s === "canceled" || s === "batal") return "cancelled";
  // Map legacy 'pending', 'confirmed', 'new', '' -> 'diterima'
  return "diterima";
}

/**
 * Map UI Indonesian food status to values accepted by Postgres
 * constraint `food_orders_status_check` (pending, preparing, delivered, cancelled).
 */
export function toDbFoodStatus(
  uiStatus: NormalizedFoodStatus
): "pending" | "preparing" | "diantar" | "delivered" | "cancelled" {
  if (uiStatus === "disiapkan") return "preparing";
  if (uiStatus === "diantar") return "diantar";
  if (uiStatus === "sampai") return "delivered";
  if (uiStatus === "cancelled") return "cancelled";
  return "pending";
}

export function extractBookingCodeFromNote(note: unknown): string | null {
  if (typeof note !== "string") return null;
  const m = note.match(/Booking:\s*([A-Z0-9-]{4,32})/i);
  return m ? m[1].toUpperCase() : null;
}

export function extractPaymentFromNote(note: unknown): string | null {
  if (typeof note !== "string") return null;
  const m = note.match(/Bayar:\s*([^|]+)/i);
  return m ? m[1].trim() : null;
}

export function getStationGroup(name: string, type?: string): "VIP Room" | "PS4" | "Meja Board" {
  const n = name.toLowerCase();
  const t = String(type ?? "").toLowerCase();
  if (n.includes("vip") || t === "vip") return "VIP Room";
  if (n.includes("board") || t === "board") return "Meja Board";
  return "PS4";
}

export function naturalCompareNames(a: string, b: string): number {
  return a.localeCompare(b, "id", { numeric: true, sensitivity: "base" });
}
