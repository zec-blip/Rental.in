import type {
  Station,
  StationBookingSlot,
  StationHold,
  StationSession,
  StationVisualStatus,
} from "@/types/rentalin";

export interface ComputeStationStatusInput {
  station: Station;
  session: StationSession | null;
  hold: StationHold | null;
  bookings: StationBookingSlot[];
  slotStartMs: number;
  slotEndMs: number;
  nowMs: number;
}

export interface ComputeStationStatusOutput {
  status: StationVisualStatus;
  remainingMs: number | null;
}

const TEN_MINUTES_MS = 10 * 60 * 1000;

/**
 * Pure function to derive station visual status from live state + injected clock.
 */
export function computeStationStatus(
  input: ComputeStationStatusInput
): ComputeStationStatusOutput {
  const { station, session, hold, bookings, slotStartMs, slotEndMs, nowMs } =
    input;

  if (!station.is_active) {
    return { status: "perawatan", remainingMs: null };
  }

  // Check active hold (5-minute queue claim window)
  if (hold && !hold.claimed) {
    const holdExp = Date.parse(hold.expires_at);
    if (holdExp > nowMs) {
      return { status: "dipegang", remainingMs: holdExp - nowMs };
    }
  }

  // Check active live session
  if (session && !session.closed_at) {
    const endsAt = Date.parse(session.ends_at);
    const remaining = endsAt - nowMs;
    if (remaining > 0) {
      if (remaining <= TEN_MINUTES_MS) {
        return { status: "tinggal_10_menit", remainingMs: remaining };
      }
      return { status: "sedang_main", remainingMs: remaining };
    }
  }

  // Check overlapping confirmed/checked-in or unexpired pending booking for the selected time slot
  const hasOverlap = bookings.some((b) => {
    if (b.station_id !== station.id) return false;
    const active =
      b.status === "confirmed" ||
      b.status === "checked_in" ||
      (b.status === "pending" &&
        (!b.expires_at || Date.parse(b.expires_at) > nowMs));
    if (!active) return false;
    const bStart = Date.parse(b.start_at);
    const bEnd = Date.parse(b.end_at);
    return bStart < slotEndMs && bEnd > slotStartMs;
  });

  if (hasOverlap) {
    return { status: "dipesan_nanti", remainingMs: null };
  }

  return { status: "kosong", remainingMs: null };
}

export const STATUS_META: Record<
  StationVisualStatus,
  { label: string; colorVar: string; textDark?: boolean }
> = {
  kosong: { label: "Kosong", colorVar: "var(--tosca)" },
  dipegang: { label: "Dipegang 5:00", colorVar: "var(--kuning)", textDark: true },
  sedang_main: { label: "Sedang Main", colorVar: "var(--abu-hangus)" },
  tinggal_10_menit: { label: "Tinggal ≤10m", colorVar: "var(--tomat)" },
  dipesan_nanti: { label: "Dipesan", colorVar: "var(--biru-tinta)" },
  perawatan: { label: "Perawatan", colorVar: "var(--abu-hangus)" },
};
