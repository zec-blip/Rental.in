/**
 * Parse a PostgreSQL tstzrange string (e.g. '["2026-12-16 13:00:00+07","2026-12-16 15:00:00+07")')
 * into ISO-8601 start_at and end_at timestamps.
 */
export function parsePgRange(rangeStr: string | null | undefined): {
  start_at: string;
  end_at: string;
} | null {
  if (!rangeStr || typeof rangeStr !== "string") return null;
  const trimmed = rangeStr.trim();
  if (trimmed.length < 3) return null;
  const inner = trimmed.slice(1, -1);
  const commaIdx = inner.indexOf(",");
  if (commaIdx === -1) return null;

  const cleanPart = (raw: string) => {
    let s = raw.trim();
    if (
      (s.startsWith('"') && s.endsWith('"')) ||
      (s.startsWith("'") && s.endsWith("'"))
    ) {
      s = s.slice(1, -1);
    }
    // Normalize Postgres offset format ("2026-12-26 14:00:00+00" -> "2026-12-26T14:00:00+00:00")
    s = s.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
    const ms = Date.parse(s);
    if (Number.isNaN(ms)) return null;
    return new Date(ms).toISOString();
  };

  const start_at = cleanPart(inner.slice(0, commaIdx));
  const end_at = cleanPart(inner.slice(commaIdx + 1));
  if (!start_at || !end_at) return null;
  return { start_at, end_at };
}

