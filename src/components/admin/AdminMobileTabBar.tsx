"use client";

import { AnimatePresence, motion, type PanInfo } from "motion/react";
import type { AdminSection } from "@/components/admin/AdminShell";
import {
  IconCalendar,
  IconChart,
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
import { TalFoodMascot } from "@/components/ui/TalFoodMascot";
import { jelly, press, sheet, slide } from "@/lib/admin/motion";

const MORE_GROUPS = [
  {
    title: "Operasional",
    items: [
      { key: "booking" as AdminSection, label: "Daftar Booking", bg: "#38BDF8", icon: <IconCalendar size={16} /> },
      { key: "game" as AdminSection, label: "Katalog Game", bg: "#A78BFA", icon: <IconGamepad size={16} /> },
    ],
  },
  {
    title: "Kelola",
    items: [
      { key: "pengaturan" as AdminSection, label: "Paket & Jam Buka", bg: "#FFD60A", icon: <IconSettings size={16} /> },
      { key: "pelanggan" as AdminSection, label: "Pelanggan", bg: "#34D399", icon: <IconUsers size={16} /> },
    ],
  },
  {
    title: "Laporan",
    items: [
      { key: "laporan" as AdminSection, label: "Omzet & Grafik", bg: "#38BDF8", icon: <IconChart size={16} /> },
      { key: "log" as AdminSection, label: "Log Aktivitas", bg: "#8B93A3", icon: <IconHistory size={16} /> },
    ],
  },
];

export function AdminMobileTabBar({
  active,
  foodBadge,
  moreOpen,
  onSetMoreOpen,
  onSelect,
  onLogout,
}: {
  active: AdminSection;
  foodBadge: number;
  moreOpen: boolean;
  onSetMoreOpen: (v: boolean) => void;
  onSelect: (s: AdminSection) => void;
  onLogout: () => void;
}) {
  const handleSelect = (s: AdminSection) => {
    onSelect(s);
    onSetMoreOpen(false);
  };

  const handleSheetDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 400) {
      onSetMoreOpen(false);
    }
  };

  const tabItems: { key: AdminSection | "more"; label: string }[] = [
    { key: "dashboard", label: "Hari Ini" },
    { key: "denah", label: "Jadwal" },
    { key: "scan", label: "Scan" },
    { key: "pesanan", label: "Pesanan" },
    { key: "more", label: "Lainnya" },
  ];

  return (
    <>
      <nav
        aria-label="Navigasi admin HP"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-[#232A38] bg-[#0B0F17]/92 px-2 pb-[env(safe-area-inset-bottom,0px)] backdrop-blur-xl md:hidden"
      >
        <div className="grid h-[64px] grid-cols-5 items-center gap-1">
          {tabItems.map((tab) => {
            const isMore = tab.key === "more";
            const isScan = tab.key === "scan";
            const isActive = isMore ? moreOpen : active === tab.key;

            if (isScan) {
              return (
                <motion.button
                  key="scan"
                  type="button"
                  {...press}
                  onClick={() => handleSelect("scan")}
                  className="relative flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5"
                >
                  <span className="-mt-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD60A] text-[#0B0F17] ring-4 ring-[#0B0F17]">
                    <IconQr size={21} />
                  </span>
                  <span className="text-[10px] font-extrabold text-[#FFD60A]">Scan</span>
                </motion.button>
              );
            }

            return (
              <motion.button
                key={tab.key}
                type="button"
                {...press}
                onClick={() => {
                  if (isMore) onSetMoreOpen(!moreOpen);
                  else handleSelect(tab.key as AdminSection);
                }}
                className={`relative flex min-h-[48px] cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-bold transition-colors ${
                  isActive ? "text-[#38BDF8]" : "text-[#8B93A3]"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="tab"
                    transition={slide}
                    className="absolute inset-x-1 inset-y-1 rounded-2xl bg-[#171E2C]"
                  />
                )}
                <motion.span
                  key={isActive ? `${tab.key}-active` : `${tab.key}-idle`}
                  animate={isActive ? jelly : { scaleX: 1, scaleY: 1 }}
                  className="relative z-10"
                >
                  {tab.key === "dashboard" && <IconHome size={20} />}
                  {tab.key === "denah" && <IconMap size={20} />}
                  {tab.key === "pesanan" && (
                    <span className="relative block">
                      <TalFoodMascot size={20} />
                      {foodBadge > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FFD60A] px-1 font-mono text-[9px] font-black text-[#0B0F17]">
                          {foodBadge}
                        </span>
                      )}
                    </span>
                  )}
                  {isMore && <IconMenu size={20} />}
                </motion.span>
                <span className="relative z-10 leading-none">{tab.label}</span>
              </motion.button>
            );
          })}
        </div>
      </nav>

      {/* iOS Settings-style Draggable "Lainnya" Sheet */}
      <AnimatePresence>
        {moreOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => onSetMoreOpen(false)}
            className="fixed inset-0 z-[120] flex items-end bg-black/70 md:hidden"
          >
            <motion.div
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleSheetDragEnd}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={sheet}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[85dvh] w-full overflow-y-auto rounded-t-[24px] bg-[#121722] px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]"
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-white/20" />
              <p className="mb-3 px-2 text-lg font-extrabold text-white">Lainnya</p>

              <div className="space-y-5">
                {MORE_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="mb-1.5 px-2 text-[11px] font-bold uppercase tracking-wider text-[#8B93A3]">
                      {group.title}
                    </p>
                    <div className="overflow-hidden rounded-2xl bg-[#171E2C]/80">
                      {group.items.map((item, idx) => (
                        <div key={item.key}>
                          <motion.button
                            type="button"
                            {...press}
                            onClick={() => handleSelect(item.key)}
                            className="flex h-[52px] w-full cursor-pointer items-center gap-3 px-3.5 text-left"
                          >
                            <span
                              className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg text-[#0B0F17]"
                              style={{ backgroundColor: item.bg }}
                            >
                              {item.icon}
                            </span>
                            <span className="flex-1 text-[15px] font-semibold text-white">
                              {item.label}
                            </span>
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="#8B93A3"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="m9 18 6-6-6-6" />
                            </svg>
                          </motion.button>
                          {idx < group.items.length - 1 && (
                            <div className="ml-[58px] h-px bg-[#232A38]" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="overflow-hidden rounded-2xl bg-[#171E2C]/80">
                  <motion.button
                    type="button"
                    {...press}
                    onClick={onLogout}
                    className="flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 text-[15px] font-bold text-[#F87171]"
                  >
                    <IconLogout size={18} />
                    <span>Keluar (Logout)</span>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
