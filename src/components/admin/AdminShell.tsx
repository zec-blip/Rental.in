"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Kosi } from "@/components/ui/Kosi";
import { TalFoodMascot } from "@/components/ui/TalFoodMascot";
import { adminJellyKeyframes, adminSpring } from "@/lib/admin/motion";
import {
  IconCalendar,
  IconChart,
  IconFood,
  IconGamepad,
  IconHome,
  IconLogout,
  IconMap,
  IconMenu,
  IconQr,
  IconSettings,
  IconUsers,
} from "@/components/admin/AdminIcons";

export type AdminSection =
  | "dashboard"
  | "denah"
  | "booking"
  | "scan"
  | "pesanan"
  | "game"
  | "pengaturan"
  | "pelanggan"
  | "laporan"
  | "log";

interface NavItem {
  key: AdminSection;
  label: string;
  icon: (props: { size?: number }) => ReactNode;
}

const SIDEBAR_MAIN: NavItem[] = [
  { key: "dashboard", label: "Hari Ini", icon: (p) => <IconHome {...p} /> },
  { key: "denah", label: "Jadwal", icon: (p) => <IconMap {...p} /> },
  { key: "pesanan", label: "Pesanan", icon: (p) => <TalFoodMascot size={p.size ?? 18} /> },
  { key: "scan", label: "Scan", icon: (p) => <IconQr {...p} /> },
  { key: "game", label: "Menu", icon: (p) => <IconGamepad {...p} /> },
  { key: "pelanggan", label: "Pelanggan", icon: (p) => <IconUsers {...p} /> },
  { key: "laporan", label: "Laporan", icon: (p) => <IconChart {...p} /> },
  { key: "booking", label: "Lainnya", icon: (p) => <IconMenu {...p} /> },
];

export interface SidebarFavoriteGame {
  id: string;
  title: string;
  coverUrl?: string | null;
  playCount: number;
  pinned: boolean;
}

export function AdminShell({
  displayName,
  active,
  badges,
  favoriteGames = [],
  onSelectFavoriteGame,
  onTogglePinGame,
  searchValue = "",
  onSearchChange,
  soundEnabled = true,
  onToggleSound,
  onSelect,
  onLogout,
  detailPanel,
  children,
}: {
  displayName: string;
  active: AdminSection;
  badges?: Partial<Record<AdminSection, number>>;
  favoriteGames?: SidebarFavoriteGame[];
  onSelectFavoriteGame?: (gameId: string) => void;
  onTogglePinGame?: (gameId: string) => void;
  searchValue?: string;
  onSearchChange?: (v: string) => void;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onSelect: (s: AdminSection) => void;
  onLogout: () => void;
  detailPanel?: ReactNode;
  children: ReactNode;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [spinningStarId, setSpinningStarId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
        if (onSearchChange) {
          e.preventDefault();
          searchRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onSearchChange]);

  const selectAndClose = (s: AdminSection) => {
    onSelect(s);
    setMoreOpen(false);
  };

  const notifCount = badges?.dashboard ?? 0;

  return (
    <div
      className="flex min-h-dvh text-white"
      style={{
        backgroundColor: "#0B0F17",
      }}
    >
      {/* PC Left Sidebar (220px, clean, NO group titles) */}
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[#232A38] bg-[#0B0F17] transition-all duration-150 md:flex ${
          collapsed ? "w-[72px] p-3" : "w-[220px] p-4"
        }`}
      >
        <div className="mb-5 flex items-center justify-between gap-2 px-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <Kosi size={28} mood="happy" className="shrink-0" />
            {!collapsed && (
              <span className="truncate font-display text-[15px] font-extrabold text-white">
                Rental<span className="text-[#FFD60A]">.in</span>
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#8B93A3] hover:bg-[#171E2C] hover:text-white"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="16" rx="2" />
              <line x1="9" y1="4" x2="9" y2="20" />
            </svg>
          </button>
        </div>

        {/* Main flat menu (sliding layoutId active pill + jelly icon) */}
        <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto">
          {SIDEBAR_MAIN.map((item) => {
            const isActive = active === item.key;
            return (
              <motion.button
                key={item.key}
                type="button"
                whileTap={{ scale: 0.95, transition: adminSpring.press }}
                onClick={() => onSelect(item.key)}
                title={item.label}
                className={`relative flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-semibold transition-colors ${
                  isActive ? "text-white" : "text-[#8B93A3] hover:bg-[#121722] hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="admin-sidebar-active"
                    transition={adminSpring.layout}
                    className="absolute inset-0 rounded-xl bg-[#171E2C]"
                  />
                )}
                <motion.span
                  key={isActive ? `${item.key}-on` : `${item.key}-off`}
                  animate={isActive ? adminJellyKeyframes : { scaleX: 1, scaleY: 1 }}
                  className={`relative z-10 flex items-center justify-center ${
                    isActive ? "text-[#38BDF8]" : "text-[#8B93A3]"
                  }`}
                >
                  {item.icon({ size: 17 })}
                </motion.span>
                {!collapsed && (
                  <span className="relative z-10 min-w-0 flex-1 truncate">{item.label}</span>
                )}
              </motion.button>
            );
          })}

          <div className="my-3 h-px bg-[#232A38]" />

          {/* Notifications row */}
          <button
            type="button"
            onClick={() => onSelect("booking")}
            className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-semibold text-[#8B93A3] hover:bg-[#121722] hover:text-white"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
            {!collapsed && (
              <>
                <span className="flex-1 truncate">Notifikasi</span>
                {notifCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F87171] px-1.5 font-mono text-[10px] font-extrabold text-[#0B0F17]">
                    {notifCount}
                  </span>
                )}
              </>
            )}
          </button>

          <div className="my-3 h-px bg-[#232A38]" />
          {!collapsed && (
            <p className="mb-1.5 px-2.5 text-[11px] font-semibold text-[#8B93A3]">
              Game Favorit
            </p>
          )}
          <div className="space-y-1">
            {favoriteGames.length === 0 ? (
              !collapsed && (
                <p className="px-2.5 py-1.5 text-[11px] text-[#8B93A3]">
                  Belum ada game favorit
                </p>
              )
            ) : (
              favoriteGames.slice(0, 5).map((g) => (
                <div
                  key={g.id}
                  className={`group flex h-9 items-center gap-2.5 rounded-xl px-1.5 transition-colors hover:bg-[#121722] ${
                    collapsed ? "justify-center" : ""
                  }`}
                >
                  <button
                    type="button"
                    title={g.title}
                    onClick={() => onSelectFavoriteGame?.(g.id)}
                    className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left outline-none active:scale-[0.96] transition-transform duration-150"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-[#171E2C] transition-transform duration-200 group-hover:scale-110 group-hover:-rotate-3">
                      {g.coverUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={g.coverUrl}
                          alt={g.title}
                          className="h-full w-full object-cover object-center"
                        />
                      ) : (
                        <Kosi size={24} mood="happy" />
                      )}
                    </span>
                    {!collapsed && (
                      <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-slate-200 group-hover:text-white">
                        {g.title}
                      </span>
                    )}
                  </button>

                  {!collapsed && (
                    <button
                      type="button"
                      aria-label={g.pinned ? `Lepas semat ${g.title}` : `Sematkan ${g.title}`}
                      onClick={() => {
                        setSpinningStarId(g.id);
                        window.setTimeout(() => setSpinningStarId(null), 320);
                        onTogglePinGame?.(g.id);
                      }}
                      className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md outline-none transition-transform duration-200 hover:scale-110 active:scale-90"
                      style={{
                        transform: spinningStarId === g.id ? "rotate(180deg) scale(1.25)" : undefined,
                      }}
                    >
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill={g.pinned ? "#FFD60A" : "none"}
                        stroke="#FFD60A"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                      </svg>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </nav>

        <div className="mt-3 border-t border-[#232A38] pt-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-xs font-bold text-[#F87171] hover:bg-[#F87171]/10"
          >
            <IconLogout size={17} />
            {!collapsed && <span>Keluar</span>}
          </button>
        </div>
      </aside>

      {/* Right Column: Topbar (72px) + Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* PC Topbar (72px) */}
        <header className="sticky top-0 z-30 hidden h-[72px] shrink-0 items-center justify-between border-b border-[#232A38] bg-[#0B0F17]/95 px-6 backdrop-blur-md md:flex">
          <div className="relative w-[250px]">
            <svg
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#8B93A3]"
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              ref={searchRef}
              type="search"
              value={searchValue}
              onChange={(e) => onSearchChange?.(e.target.value)}
              placeholder="Cari..."
              className="h-9 w-full rounded-xl border border-[#232A38] bg-[#121722] pl-9 pr-14 text-xs text-white placeholder:text-[#8B93A3] outline-none focus:border-[#38BDF8]"
            />
            <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-[#232A38] bg-[#0B0F17] px-1.5 py-0.5 font-mono text-[9px] text-[#8B93A3]">
              Ctrl F
            </span>
          </div>

          <div className="flex items-center gap-3">
            {onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                title={soundEnabled ? "Matikan bunyi notifikasi" : "Nyalakan bunyi notifikasi"}
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#232A38] bg-[#121722] transition-colors ${
                  soundEnabled ? "text-[#FFD60A]" : "text-[#8B93A3]"
                }`}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  {soundEnabled ? (
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                  ) : (
                    <line x1="23" y1="9" x2="17" y2="15" />
                  )}
                </svg>
              </button>
            )}
            <span className="text-xs font-bold text-slate-200">{displayName || "Admin"}</span>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1">
          <main className="min-w-0 flex-1 overflow-x-hidden px-4 pt-4 pb-28 md:px-8 md:py-6">
            {/* Mobile top brand bar */}
            <div className="mb-4 flex items-center justify-between md:hidden">
              <div className="flex items-center gap-2">
                <Kosi size={26} mood="happy" />
                <p className="font-display text-base font-extrabold">
                  Rental<span className="text-[#FFD60A]">.in</span>
                </p>
              </div>
              <span className="rounded-full bg-[#171E2C] px-2.5 py-0.5 text-[10px] font-bold text-[#38BDF8]">
                {displayName || "Admin"}
              </span>
            </div>
            {children}
          </main>

          {/* PC Right Detail Panel (420px) */}
          {detailPanel && (
            <aside className="sticky top-[72px] hidden h-[calc(100dvh-72px)] w-[420px] shrink-0 overflow-y-auto border-l border-[#232A38] bg-[#121722] p-6 xl:block">
              {detailPanel}
            </aside>
          )}
        </div>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Navigasi admin"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 items-end border-t border-[#232A38] bg-[#0B0F17]/95 px-1 pt-2 pb-[calc(0.55rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => selectAndClose("dashboard")}
          className={`flex flex-col items-center gap-1 py-0.5 text-[10px] font-bold ${
            active === "dashboard" ? "text-[#38BDF8]" : "text-[#8B93A3]"
          }`}
        >
          <IconHome size={19} />
          <span>Hari Ini</span>
        </button>

        <button
          type="button"
          onClick={() => selectAndClose("denah")}
          className={`flex flex-col items-center gap-1 py-0.5 text-[10px] font-bold ${
            active === "denah" ? "text-[#38BDF8]" : "text-[#8B93A3]"
          }`}
        >
          <IconMap size={19} />
          <span>Jadwal</span>
        </button>

        <button
          type="button"
          onClick={() => selectAndClose("scan")}
          className="flex flex-col items-center gap-1 pb-0.5"
        >
          <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD60A] text-[#0B0F17] ring-4 ring-[#0B0F17]">
            <IconQr size={21} />
          </span>
          <span className="text-[10px] font-extrabold text-[#FFD60A]">Scan</span>
        </button>

        <button
          type="button"
          onClick={() => selectAndClose("pesanan")}
          className={`relative flex flex-col items-center gap-1 py-0.5 text-[10px] font-bold ${
            active === "pesanan" ? "text-[#38BDF8]" : "text-[#8B93A3]"
          }`}
        >
          <span className="relative">
            <IconFood size={19} />
            {(badges?.pesanan ?? 0) > 0 && (
              <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FFD60A] px-1 font-mono text-[9px] font-black text-[#0B0F17]">
                {badges?.pesanan}
              </span>
            )}
          </span>
          <span>Pesanan</span>
        </button>

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className={`flex flex-col items-center gap-1 py-0.5 text-[10px] font-bold ${
            moreOpen ? "text-[#38BDF8]" : "text-[#8B93A3]"
          }`}
        >
          <IconMenu size={19} />
          <span>Lainnya</span>
        </button>
      </nav>

      {/* Mobile "Lainnya" Sheet */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end bg-black/70 backdrop-blur-[2px] md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="max-h-[82dvh] w-full overflow-y-auto rounded-t-3xl border-t border-[#232A38] bg-[#121722] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />
            <div className="grid grid-cols-1 gap-1.5">
              {[
                { key: "booking" as AdminSection, label: "Daftar Booking", icon: <IconCalendar size={18} /> },
                { key: "game" as AdminSection, label: "Menu & Game", icon: <IconGamepad size={18} /> },
                { key: "pengaturan" as AdminSection, label: "Paket & Jam Buka", icon: <IconSettings size={18} /> },
                { key: "pelanggan" as AdminSection, label: "Pelanggan", icon: <IconUsers size={18} /> },
                { key: "laporan" as AdminSection, label: "Laporan", icon: <IconChart size={18} /> },
                { key: "log" as AdminSection, label: "Log Aktivitas", icon: <IconMenu size={18} /> },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectAndClose(item.key)}
                  className="flex items-center gap-3 rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-left text-sm font-bold text-white"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <div className="mt-4 border-t border-[#232A38] pt-3">
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#F87171]/15 py-3 text-sm font-bold text-[#F87171]"
              >
                <IconLogout size={18} />
                <span>Keluar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
