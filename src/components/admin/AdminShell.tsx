"use client";

import { useState, type ReactNode } from "react";
import { Kosi } from "@/components/ui/Kosi";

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

const SIDEBAR_ITEMS: { key: AdminSection; label: string; roles: string[] }[] = [
  { key: "dashboard", label: "Dashboard", roles: ["owner", "kasir", "dapur"] },
  { key: "denah", label: "Denah Live", roles: ["owner", "kasir"] },
  { key: "booking", label: "Booking", roles: ["owner", "kasir"] },
  { key: "scan", label: "Scan QR", roles: ["owner", "kasir", "dapur"] },
  { key: "pesanan", label: "Tal.Food", roles: ["owner", "dapur"] },
  { key: "game", label: "Game", roles: ["owner"] },
  { key: "pengaturan", label: "Paket & Jam", roles: ["owner"] },
  { key: "pelanggan", label: "Pelanggan", roles: ["owner", "kasir"] },
  { key: "laporan", label: "Laporan", roles: ["owner"] },
  { key: "log", label: "Log Aktivitas", roles: ["owner"] },
];

export function AdminShell({
  role,
  displayName,
  active,
  onSelect,
  onLogout,
  detailPanel,
  children,
}: {
  role: "owner" | "kasir" | "dapur";
  displayName: string;
  active: AdminSection;
  onSelect: (s: AdminSection) => void;
  onLogout: () => void;
  detailPanel?: ReactNode;
  children: ReactNode;
}) {
  const [moreOpen, setMoreOpen] = useState(false);
  const allowed = SIDEBAR_ITEMS.filter((i) => i.roles.includes(role));

  return (
    <div className="flex min-h-dvh bg-[#0B0F17] text-white">
      {/* PC Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-[#232A38] bg-[#121722] p-3.5 md:flex">
        <div className="mb-5 flex items-center gap-2.5 border-b border-white/[0.06] px-2 pb-4 pt-1">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#0B0F17]">
            <Kosi size={26} mood="happy" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-base font-extrabold leading-tight text-white">
              Rental.in <span className="text-[#FFD60A]">Admin</span>
            </p>
            <p className="mt-0.5 truncate text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
              {role} · {displayName}
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {allowed.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelect(item.key)}
              className={`flex w-full cursor-pointer items-center rounded-lg px-3 py-2 text-left text-xs font-bold transition-colors ${
                active === item.key
                  ? "bg-[#38BDF8]/15 text-[#38BDF8]"
                  : "text-slate-300 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button
          type="button"
          onClick={onLogout}
          className="mt-4 w-full cursor-pointer rounded-lg border border-[#232A38] px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/10"
        >
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 overflow-x-hidden px-4 pt-4 pb-24 md:px-6 md:pb-8">
        <div className="mb-4 flex items-center justify-between md:hidden">
          <p className="font-display text-base font-extrabold">
            Rental.in <span className="text-[#FFD60A]">Admin</span>
          </p>
          <span className="rounded-full bg-[#38BDF8]/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#38BDF8]">
            {role}
          </span>
        </div>
        {children}
      </main>

      {/* PC Right Detail Panel */}
      {detailPanel && (
        <aside className="hidden w-80 shrink-0 border-l border-[#232A38] bg-[#121722] p-4 xl:block">
          {detailPanel}
        </aside>
      )}

      {/* Mobile Bottom Nav (Dashboard, Denah, Scan center, Pesanan, Lainnya) */}
      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 items-center border-t border-[#232A38] bg-[#121722] px-1 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] md:hidden">
        <button
          type="button"
          onClick={() => onSelect("dashboard")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
            active === "dashboard" ? "text-[#38BDF8]" : "text-slate-400"
          }`}
        >
          <span>Home</span>
        </button>
        <button
          type="button"
          onClick={() => onSelect("denah")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
            active === "denah" ? "text-[#38BDF8]" : "text-slate-400"
          }`}
        >
          <span>Denah</span>
        </button>
        <button
          type="button"
          onClick={() => onSelect("scan")}
          className="mx-auto -mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD60A] text-[10px] font-black text-[#0B0F17] shadow-lg"
        >
          SCAN
        </button>
        <button
          type="button"
          onClick={() => onSelect("pesanan")}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
            active === "pesanan" ? "text-[#38BDF8]" : "text-slate-400"
          }`}
        >
          <span>Pesanan</span>
        </button>
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-400"
        >
          <span>Lainnya</span>
        </button>
      </nav>

      {/* Mobile "Lainnya" drawer */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/70 md:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full space-y-2 rounded-t-2xl border-t border-[#232A38] bg-[#121722] p-4 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            {allowed.map((i) => (
              <button
                key={i.key}
                type="button"
                onClick={() => {
                  onSelect(i.key);
                  setMoreOpen(false);
                }}
                className="w-full rounded-lg bg-white/5 px-4 py-2.5 text-left text-xs font-bold text-white"
              >
                {i.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onLogout}
              className="w-full rounded-lg bg-rose-500/15 px-4 py-2.5 text-left text-xs font-bold text-rose-300"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
