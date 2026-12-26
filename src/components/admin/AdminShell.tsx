"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Kosi } from "@/components/ui/Kosi";
import { TalFoodMascot } from "@/components/ui/TalFoodMascot";
import { AdminMobileTabBar } from "@/components/admin/AdminMobileTabBar";
import { adminJellyKeyframes, adminRowVariants, adminSpring } from "@/lib/admin/motion";
import {
  IconCalendar,
  IconChart,
  IconGamepad,
  IconHome,
  IconLogout,
  IconMap,
  IconQr,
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
  { key: "booking", label: "Booking", icon: (p) => <IconCalendar {...p} /> },
  { key: "game", label: "Menu", icon: (p) => <IconGamepad {...p} /> },
  { key: "pelanggan", label: "Pelanggan", icon: (p) => <IconUsers {...p} /> },
  { key: "laporan", label: "Laporan", icon: (p) => <IconChart {...p} /> },
];

export interface SidebarNotification {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  onClick: () => void;
}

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
  notifications = [],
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
  notifications?: SidebarNotification[];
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
  const [notifOpen, setNotifOpen] = useState(false);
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
        <div
          className={`mb-5 flex px-1 ${
            collapsed
              ? "flex-col items-center gap-2.5"
              : "items-center justify-between gap-2"
          }`}
        >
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

          {/* Notifications row — opens animated notification drawer */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.95, transition: adminSpring.press }}
            onClick={() => setNotifOpen((v) => !v)}
            className={`flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-left text-[13px] font-semibold transition-colors ${
              notifOpen
                ? "bg-[#171E2C] text-white"
                : "text-[#8B93A3] hover:bg-[#121722] hover:text-white"
            }`}
          >
            <motion.span
              key={notifOpen ? "bell-on" : "bell-off"}
              animate={notifOpen ? adminJellyKeyframes : { scaleX: 1, scaleY: 1 }}
              className="flex shrink-0 items-center justify-center"
            >
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={notifOpen ? "#38BDF8" : "currentColor"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </motion.span>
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
          </motion.button>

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
          <main
            className={`min-w-0 flex-1 overflow-x-hidden px-4 pb-28 md:px-8 md:py-6 ${
              active === "dashboard" ? "pt-0" : "pt-4"
            }`}
          >
            {/* Mobile top brand bar (hidden on dashboard because AdminMobileToday has its own collapsing header) */}
            {active !== "dashboard" && (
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
            )}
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

      {/* PC Notification Drawer (smooth spring slide + staggered items) */}
      <AnimatePresence>
        {notifOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-[90] flex justify-start bg-black/45 backdrop-blur-[2px]"
            onClick={() => setNotifOpen(false)}
          >
            <motion.aside
              initial={{ x: -32, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -28, opacity: 0 }}
              transition={adminSpring.sheet}
              onClick={(e) => e.stopPropagation()}
              className={`mt-0 flex h-dvh w-[340px] max-w-[90vw] flex-col border-r border-[#232A38] bg-[#121722] p-5 shadow-2xl ${
                collapsed ? "ml-[72px]" : "ml-[220px]"
              }`}
            >
              <div className="mb-4 flex items-center justify-between border-b border-[#232A38] pb-3">
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-base font-extrabold text-white">
                    Notifikasi
                  </h2>
                  {notifications.length > 0 && (
                    <motion.span
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={adminSpring.pop}
                      className="rounded-full bg-[#F87171] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0B0F17]"
                    >
                      {notifications.length}
                    </motion.span>
                  )}
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.94, transition: adminSpring.press }}
                  onClick={() => setNotifOpen(false)}
                  className="cursor-pointer rounded-lg bg-[#171E2C] px-2.5 py-1 text-xs font-bold text-[#8B93A3] hover:text-white"
                >
                  Tutup
                </motion.button>
              </div>

              <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto">
                {notifications.length === 0 ? (
                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={adminSpring.pop}
                    className="py-10 text-center text-xs text-[#8B93A3]"
                  >
                    Tidak ada notifikasi baru.
                  </motion.p>
                ) : (
                  notifications.map((n, idx) => (
                    <motion.div
                      key={n.id}
                      custom={idx}
                      variants={adminRowVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="space-y-2 border-b border-[#232A38] pt-1 pb-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#FFD60A]">
                            {n.tag}
                          </p>
                          <p className="mt-0.5 text-[13px] font-bold text-white">
                            {n.title}
                          </p>
                          <p className="text-[11px] text-[#8B93A3]">{n.subtitle}</p>
                        </div>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95, transition: adminSpring.press }}
                        onClick={() => {
                          setNotifOpen(false);
                          n.onClick();
                        }}
                        className="cursor-pointer rounded-full bg-[#CFE8FF] px-3 py-1.5 text-[11px] font-extrabold text-[#0B0F17]"
                      >
                        {n.cta}
                      </motion.button>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile iOS HIG Tab Bar + Draggable "Lainnya" Settings Sheet */}
      <AdminMobileTabBar
        active={active}
        foodBadge={badges?.pesanan ?? 0}
        moreOpen={moreOpen}
        onSetMoreOpen={setMoreOpen}
        onSelect={selectAndClose}
        onLogout={onLogout}
      />
    </div>
  );
}
