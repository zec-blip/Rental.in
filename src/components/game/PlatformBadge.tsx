import type { PlatformType } from "@/types/rentalin";

interface PlatformBadgeProps {
  platforms: PlatformType[];
  className?: string;
}

const PLATFORM_STYLES: Record<
  PlatformType,
  { label: string; bg: string; fg: string }
> = {
  PS5: { label: "PS5", bg: "#0A84FF", fg: "#FFFFFF" },
  PS4: { label: "PS4", bg: "#1D1A2F", fg: "#FFF4DC" },
  BOARD: { label: "BOARD", bg: "#FFC93C", fg: "#1D1A2F" },
};

export function PlatformBadge({
  platforms,
  className = "",
}: PlatformBadgeProps) {
  const unique = Array.from(new Set(platforms));
  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`}>
      {unique.map((plat) => {
        const s = PLATFORM_STYLES[plat] ?? PLATFORM_STYLES.PS5;
        return (
          <span
            key={plat}
            className="inline-flex items-center rounded-[5px] border-[1.5px] border-[#1D1A2F] px-1.5 py-[2px] font-mono text-[9px] font-bold leading-none tracking-wide"
            style={{ backgroundColor: s.bg, color: s.fg }}
          >
            {s.label}
          </span>
        );
      })}
    </div>
  );
}
