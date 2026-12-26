"use client";

import { useState, type ReactNode } from "react";
import { Kosi } from "@/components/ui/Kosi";
import {
  IconCalendar,
  IconChart,
  IconFood,
  IconGamepad,
  IconHistory,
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
  icon: (props: { size?: number; className?: string }) => ReactNode;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Operasional",
    items: [
      { key: "dashboard", label: "Dashboard", icon: (p) => <IconHome {...p} /> },
      { key: "denah", label: "Denah Meja", icon: (p) => <IconMap {...p} /> },
      { key: "pesanan", label: "Pesanan Tal.Food", icon: (p) => <IconFood {...p} /> },
      { key: "scan", label: "Scan QR", icon: (p) => <IconQr {...p} /> },
      { key: "booking", label: "Daftar Booking", icon: (p) => <IconCalendar {...p} /> },
    ],
  },
  {
    title: "Kelola",
    items: [
      { key: "game", label: "Katalog Game", icon: (p) => <IconGamepad {...p} /> },
      { key: "pengaturan", label: "Paket & Jam Buka", icon: (p) => <IconSettings {...p} /> },
      { key: "pelanggan", label: "Pelanggan", icon: (p) => <IconUsers {...p} /> },
    ],
  },
  {
    title: "Laporan",
    items: [
      { key: "laporan", label: "Omzet & CSV", icon: (p) => <IconChart {...p} /> },
      { key: "log", label: "Log Aktivitas", icon: (p) => <IconHistory {...p} /> },
    ],
  },
];

export function AdminShell({
  displayName,
  active,
  badges,
  onSelect,
  onLogout,
  detailPanel,
  children,
}: {
  displayName: string;
  active: AdminSection;
  badges?: Partial<Record<AdminSection, number>>;
  onSelect: (s: AdminSection) => void;
  onLogout: () => void;
  detailPanel?: ReactNode;
  children: ReactNode;
}) {
  const [moreOpen, setMoreOpen] = useState(false);

  const selectAndClose = (s: AdminSection) => {
    onSelect(s);
    setMoreOpen(false);
  };

  return (
    <div className="flex min-h-dvh bg-[#0B0F17] text-white">
      {/* PC Left Sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-[#232A38] bg-[#121722] p-4 md:flex">
        <div className="mb-5 flex items-center gap-3 border-b border-white/[0.06] px-1 pb-4">
          <Kosi size={34} mood="happy" className="shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-base font-extrabold leading-tight text-white">
              Rental.in <span className="text-[#FFD60A]">Admin</span>
            </p>
            <p className="mt-0.5 truncate text-[11px] font-semibold text-slate-400">
              {displayName || "Admin"}
            </p>
          </div>
        </div>

        <nav className="no-scrollbar flex-1 space-y-5 overflow-y-auto pr-0.5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 px-2.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-slate-500">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = active === item.key;
                  const count = badges?.[item.key] ?? 0;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onSelect(item.key)}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] font-bold transition-colors ${
                        isActive
                          ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                          : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <span className={isActive ? "text-[#38BDF8]" : "text-slate-400"}>
                        {item.icon({ size: 17 })}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {count > 0 && (
                        <span
                          className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                            item.key === "pesanan"
                              ? "bg-[#FFD60A] text-[#0B0F17]"
                              : "bg-white/10 text-slate-200"
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="mt-4 border-t border-white/[0.06] pt-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-xs font-bold text-rose-300 transition-colors hover:bg-rose-500/10"
          >
            <IconLogout size={17} />
            <span>Keluar (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 overflow-x-hidden px-4 pt-4 pb-28 md:px-7 md:py-6">
        {/* Mobile top brand bar */}
        <div className="mb-4 flex items-center justify-between md:hidden">
          <div className="flex items-center gap-2">
            <Kosi size={26} mood="happy" />
            <p className="font-display text-base font-extrabold">
              Rental.in <span className="text-[#FFD60A]">Admin</span>
            </p>
          </div>
          <span className="rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#38BDF8]">
            {displayName || "Admin"}
          </span>
        </div>
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>

      {/* PC Right Detail Panel */}
      {detailPanel && (
        <aside className="sticky top-0 hidden h-dvh w-80 shrink-0 overflow-y-auto border-l border-[#232A38] bg-[#121722] p-5 xl:block">
          {detailPanel}
        </aside>
      )}

      {/* Mobile Bottom Nav with Icons + Labels */}
      <nav
        aria-label="Navigasi admin"
        className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 items-end border-t border-[#232A38] bg-[#121722]/95 px-1 pt-2 pb-[calc(0.55rem+env(safe-area-inset-bottom,0px))] backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => selectAndClose("dashboard")}
          className={`flex flex-col items-center gap-1 py-0.5 text-[10px] font-bold ${
            active === "dashboard" ? "text-[#38BDF8]" : "text-slate-400"
          }`}
        >
          <IconHome size={19} />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => selectAndClose("denah")}
          className={`flex flex-col items-center gap-1 py-0.5 text-[10px] font-bold ${
            active === "denah" ? "text-[#38BDF8]" : "text-slate-400"
          }`}
        >
          <IconMap size={19} />
          <span>Denah</span>
        </button>

        <button
          type="button"
          onClick={() => selectAndClose("scan")}
          className="flex flex-col items-center gap-1 pb-0.5"
        >
          <span className="-mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD60A] text-[#0B0F17] shadow-[0_8px_20px_-4px_rgba(255,214,10,0.45)] ring-4 ring-[#121722]">
            <IconQr size={21} />
          </span>
          <span className="text-[10px] font-extrabold text-[#FFD60A]">Scan</span>
        </button>

        <button
          type="button"
          onClick={() => selectAndClose("pesanan")}
          className={`relative flex flex-col items-center gap-1 py-0.5 text-[10px] font-bold ${
            active === "pesanan" ? "text-[#38BDF8]" : "text-slate-400"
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
            moreOpen ? "text-[#38BDF8]" : "text-slate-400"
          }`}
        >
          <IconMenu size={19} />
          <span>Lainnya</span>
        </button>
      </nav>

      {/* Mobile "Lainnya" Grouped Drawer */}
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

            <div className="space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="mb-2 px-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                    {group.title}
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {group.items.map((item) => {
                      const isActive = active === item.key;
                      const count = badges?.[item.key] ?? 0;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => selectAndClose(item.key)}
                          className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-bold ${
                            isActive
                              ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                              : "bg-white/[0.04] text-white"
                          }`}
                        >
                          {item.icon({ size: 18 })}
                          <span className="flex-1">{item.label}</span>
                          {count > 0 && (
                            <span className="rounded-full bg-[#FFD60A] px-2 py-0.5 font-mono text-[10px] font-black text-[#0B0F17]">
                              {count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 border-t border-white/10 pt-4">
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-3 text-sm font-bold text-rose-300"
              >
                <IconLogout size={18} />
                <span>Keluar (Logout)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
