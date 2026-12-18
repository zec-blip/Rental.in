import { getWibParts } from "@/lib/domain/dateFormat";

export interface OperatingHours {
  openMin: number;
  closeMin: number;
  isWeekend: boolean;
  label: string;
  openLabel: string;
  midLabel: string;
  closeLabel: string;
}

export interface PlayPackage {
  id: string;
  name: string;
  tagline: string;
  minutes: number;
  hoursLabel: string;
  badge?: string;
}

export const PLAY_PACKAGES: PlayPackage[] = [
  {
    id: "sesi-cepat",
    name: "Sesi Cepat",
    tagline: "Pemanasan pas buat 1–2 match",
    minutes: 60,
    hoursLabel: "1 Jam",
  },
  {
    id: "duo-mabar",
    name: "Duo Mabar",
    tagline: "Durasi favorit main bareng teman",
    minutes: 120,
    hoursLabel: "2 Jam",
  },
  {
    id: "tiga-ronde",
    name: "Tiga Ronde",
    tagline: "Lebih puas dengan tarif hemat",
    minutes: 180,
    hoursLabel: "3 Jam",
    badge: "Hemat",
  },
  {
    id: "maraton-santai",
    name: "Maraton Santai",
    tagline: "Cocok buat tamatin mode cerita",
    minutes: 240,
    hoursLabel: "4 Jam",
    badge: "Hemat",
  },
  {
    id: "begadang-pro",
    name: "Begadang Pro",
    tagline: "Paket terpanjang paling irit",
    minutes: 300,
    hoursLabel: "5 Jam",
    badge: "Best Value",
  },
];

// Harga paket per jam dasar (Reguler 8k, Board 15k, VIP 20k) dengan diskon bertahap untuk 3-5 jam
const PACKAGE_PRICE_BY_RATE: Record<number, Record<number, number>> = {
  8000: {
    60: 8000,
    120: 16000,
    180: 22000,
    240: 28000,
    300: 35000,
  },
  15000: {
    60: 15000,
    120: 30000,
    180: 42000,
    240: 54000,
    300: 65000,
  },
  20000: {
    60: 20000,
    120: 40000,
    180: 55000,
    240: 75000,
    300: 90000,
  },
};

export function minutesToDot(totalMin: number): string {
  const norm = ((totalMin % 1440) + 1440) % 1440;
  const h = String(Math.floor(norm / 60)).padStart(2, "0");
  const m = String(norm % 60).padStart(2, "0");
  return `${h}.${m}`;
}

export function minutesToColon(totalMin: number): string {
  const norm = ((totalMin % 1440) + 1440) % 1440;
  const h = String(Math.floor(norm / 60)).padStart(2, "0");
  const m = String(norm % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function getOperatingHoursForWib(
  year: number,
  month: number,
  day: number
): OperatingHours {
  const dayOfWeek = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  if (isWeekend) {
    return {
      openMin: 14 * 60, // 14:00
      closeMin: 24 * 60, // 00:00 (midnight)
      isWeekend: true,
      label: "Sabtu – Minggu · 14.00 – 00.00 WIB",
      openLabel: "14.00",
      midLabel: "19.00",
      closeLabel: "00.00",
    };
  }
  return {
    openMin: 10 * 60 + 20, // 10:20
    closeMin: 21 * 60, // 21:00
    isWeekend: false,
    label: "Senin – Jumat · 10.20 – 21.00 WIB",
    openLabel: "10.20",
    midLabel: "15.40",
    closeLabel: "21.00",
  };
}

export function getOperatingHoursForMs(ms: number): OperatingHours {
  const wib = getWibParts(ms);
  return getOperatingHoursForWib(wib.year, wib.month, wib.day);
}

export function getPackagePrice(hourlyRate: number, minutes: number): number {
  const table = PACKAGE_PRICE_BY_RATE[hourlyRate];
  if (table && table[minutes] !== undefined) {
    return table[minutes];
  }
  const base = Math.round((hourlyRate / 60) * minutes);
  if (minutes >= 300) return Math.round(base * 0.88);
  if (minutes >= 180) return Math.round(base * 0.92);
  return base;
}

export function findPackageByMinutes(minutes: number): PlayPackage | null {
  return PLAY_PACKAGES.find((p) => p.minutes === minutes) ?? null;
}

export function buildHalfHourSlots(openMin: number, closeMin: number): number[] {
  const slots: number[] = [];
  if (openMin % 30 !== 0) {
    slots.push(openMin);
  }
  const firstAligned = Math.ceil(openMin / 30) * 30;
  for (let m = firstAligned; m <= closeMin - 60; m += 30) {
    if (!slots.includes(m)) slots.push(m);
  }
  return slots;
}
