const TZ = "Asia/Jakarta";

const TIME_FMT = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});

const DATE_LONG_FMT = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TZ,
});

const DATE_SHORT_FMT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  timeZone: TZ,
});

const DATETIME_FMT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TZ,
});

export function formatTimeWib(input: string | Date): string {
  return TIME_FMT.format(typeof input === "string" ? new Date(input) : input);
}

export function formatDateLongWib(input: string | Date): string {
  return DATE_LONG_FMT.format(typeof input === "string" ? new Date(input) : input);
}

export function formatDateShortWib(input: string | Date): string {
  return DATE_SHORT_FMT.format(typeof input === "string" ? new Date(input) : input);
}

export function formatDateTimeWib(input: string | Date): string {
  return DATETIME_FMT.format(typeof input === "string" ? new Date(input) : input);
}

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

export interface WibParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  minutesOfDay: number;
  dateKey: string;
}

export function getWibParts(ms: number): WibParts {
  const d = new Date(ms + WIB_OFFSET_MS);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const hour = d.getUTCHours();
  const minute = d.getUTCMinutes();
  const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return {
    year,
    month,
    day,
    hour,
    minute,
    minutesOfDay: hour * 60 + minute,
    dateKey,
  };
}

export function wibDateToMs(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number
): number {
  return Date.UTC(year, month - 1, day, hour, minute, 0, 0) - WIB_OFFSET_MS;
}
