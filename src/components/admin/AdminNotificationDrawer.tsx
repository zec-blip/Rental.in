"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { Kosi } from "@/components/ui/Kosi";
import { bouncy, smooth, snappy } from "@/lib/admin/motion";

export interface AdminNotificationItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  cta: string;
  onClick: () => void;
  createdAtMs?: number;
  needsAction?: boolean;
  kind?:
    | "booking_new"
    | "food_new"
    | "payment_paid"
    | "unpaid"
    | "checkin"
    | "almost_done"
    | "time_up"
    | "staff_call"
    | "cancel_request";
}

type NotifTab = "all" | "action" | "unread";

const STORAGE_READ_KEY = "rentalin_notif_read_v1";
const STORAGE_DEL_KEY = "rentalin_notif_deleted_v1";

function loadSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveSet(key: string, s: Set<string>) {
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(s)));
  } catch {
    // ignore storage errors
  }
}

function getRelativeTime(ms: number | undefined, nowMs: number): string {
  if (!ms) return "Baru saja";
  const diffMin = Math.max(0, Math.floor((nowMs - ms) / 60000));
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} jam lalu`;
  return `${Math.floor(diffHr / 24)} hr lalu`;
}

function getDayGroup(ms: number | undefined, nowMs: number): "Hari ini" | "Kemarin" | "Lebih lama" {
  if (!ms) return "Hari ini";
  const now = new Date(nowMs);
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startYesterday = startToday - 86400000;
  if (ms >= startToday) return "Hari ini";
  if (ms >= startYesterday) return "Kemarin";
  return "Lebih lama";
}

function getKindColor(tag: string): string {
  const t = tag.toLowerCase();
  if (t.includes("panggil") || t.includes("batal")) return "#F87171";
  if (t.includes("hampir") || t.includes("habis")) return "#F87171";
  if (t.includes("pesanan")) return "#FFD60A";
  if (t.includes("bayar") && t.includes("belum")) return "#FFD60A";
  if (t.includes("lunas") || t.includes("diterima")) return "#34D399";
  return "#38BDF8";
}

function NotifKindIcon({ tag }: { tag: string }) {
  const color = getKindColor(tag);
  const t = tag.toLowerCase();
  return (
    <span
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
      style={{ backgroundColor: `${color}22`, color }}
    >
      {t.includes("pesanan") ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11h18M5 11a7 7 0 0 1 14 0M12 4v1" />
          <path d="M4 15h16l-1 4H5l-1-4Z" />
        </svg>
      ) : t.includes("bayar") ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="2" />
          <path d="M2 10h20" />
        </svg>
      ) : t.includes("panggil") ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
      ) : t.includes("hampir") || t.includes("habis") ? (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      ) : (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      )}
    </span>
  );
}

function SwipeableNotifRow({
  item,
  index,
  nowMs,
  isRead,
  reduced,
  onMarkRead,
  onDelete,
  onAction,
}: {
  item: AdminNotificationItem;
  index: number;
  nowMs: number;
  isRead: boolean;
  reduced: boolean;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
  onAction: (item: AdminNotificationItem) => void;
}) {
  const [swiped, setSwiped] = useState(false);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -56 || info.velocity.x < -300) {
      setSwiped(true);
    } else if (info.offset.x > 30 || info.velocity.x > 250) {
      setSwiped(false);
    }
  };

  return (
    <motion.div
      layout
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, x: -120, height: 0 }}
      transition={
        reduced
          ? { duration: 0.14 }
          : {
              ...snappy,
              delay: Math.min(index, 7) * 0.03,
              layout: snappy,
            }
      }
      className="relative overflow-hidden border-b border-[#232A38]"
    >
      {/* Mobile-only revealed swipe-left action buttons (hidden when not swiped) */}
      <div
        className={`absolute inset-y-0 right-0 flex w-[132px] items-stretch md:hidden ${
          swiped ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setSwiped(false);
            onMarkRead(item.id);
          }}
          className="flex flex-1 cursor-pointer items-center justify-center bg-[#38BDF8]/20 text-[11px] font-bold text-[#7FE3FF]"
        >
          Dibaca
        </button>
        <button
          type="button"
          onClick={() => onDelete(item.id)}
          className="flex flex-1 cursor-pointer items-center justify-center bg-[#F87171]/25 text-[11px] font-bold text-[#FCA5A5]"
        >
          Hapus
        </button>
      </div>

      {/* Main row content (100% opaque solid bg #121722, hover solid #171E2C, zero bleed-through!) */}
      <motion.div
        drag={reduced ? false : "x"}
        dragConstraints={{ left: -132, right: 0 }}
        dragElastic={{ left: 0.12, right: 0.08 }}
        onDragEnd={handleDragEnd}
        animate={{ x: swiped ? -132 : 0 }}
        transition={snappy}
        whileTap={reduced ? undefined : { scale: 0.98 }}
        onClick={() => {
          if (swiped) {
            setSwiped(false);
            return;
          }
          onMarkRead(item.id);
        }}
        className="group relative z-10 flex cursor-pointer items-start gap-3 bg-[#121722] py-3 pr-1 transition-colors hover:bg-[#171E2C]"
      >
        <NotifKindIcon tag={item.tag} />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-[10px] font-bold uppercase tracking-wider"
              style={{ color: getKindColor(item.tag) }}
            >
              {item.tag}
            </span>
            <span className="flex items-center gap-1.5 font-mono text-[10px] text-[#8B93A3]">
              {/* PC hover-only tiny icons (no overlap with text) */}
              <span className="hidden items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 md:inline-flex">
                <button
                  type="button"
                  title="Tandai dibaca"
                  aria-label="Tandai dibaca"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMarkRead(item.id);
                  }}
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-md text-[#38BDF8] hover:bg-[#38BDF8]/15"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                </button>
                <button
                  type="button"
                  title="Hapus notifikasi"
                  aria-label="Hapus notifikasi"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item.id);
                  }}
                  className="flex h-5 w-5 cursor-pointer items-center justify-center rounded-md text-[#F87171] hover:bg-[#F87171]/15"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
                  </svg>
                </button>
              </span>
              <span>{getRelativeTime(item.createdAtMs, nowMs)}</span>
              <motion.span
                initial={false}
                animate={{
                  scale: isRead ? 0 : 1,
                  opacity: isRead ? 0 : 1,
                }}
                transition={snappy}
                className="h-2 w-2 rounded-full bg-[#38BDF8]"
              />
            </span>
          </div>

          <p className="mt-0.5 text-[13px] font-bold leading-snug text-white">
            {item.title}
          </p>
          <p className="mt-0.5 text-[11px] text-[#8B93A3]">{item.subtitle}</p>

          {item.cta && (
            <motion.button
              type="button"
              whileTap={reduced ? undefined : { scale: 0.96 }}
              onClick={(e) => {
                e.stopPropagation();
                onMarkRead(item.id);
                onAction(item);
              }}
              className="mt-2 cursor-pointer rounded-full bg-[#CFE8FF] px-3 py-1.5 text-[11px] font-extrabold text-[#0B0F17]"
            >
              {item.cta}
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function AdminNotificationBannerStack({
  banners,
  onDismiss,
  onOpen,
}: {
  banners: AdminNotificationItem[];
  onDismiss: (id: string) => void;
  onOpen: (item: AdminNotificationItem) => void;
}) {
  const reduced = Boolean(useReducedMotion());

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[220] flex flex-col items-center gap-2 px-3">
      <AnimatePresence initial={false}>
        {banners.slice(0, 3).map((b) => (
          <motion.div
            key={b.id}
            layout
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -48, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -36, scale: 0.94 }}
            transition={reduced ? { duration: 0.14 } : bouncy}
            drag={reduced ? false : "y"}
            dragConstraints={{ top: -80, bottom: 0 }}
            dragElastic={{ top: 0.25, bottom: 0.1 }}
            onDragEnd={(_, info) => {
              if (info.offset.y < -28 || info.velocity.y < -250) {
                onDismiss(b.id);
              }
            }}
            onClick={() => onOpen(b)}
            className="pointer-events-auto flex w-full max-w-[380px] cursor-pointer items-center gap-3 rounded-2xl border border-[#232A38] bg-[#171E2C]/96 px-3.5 py-3 shadow-2xl backdrop-blur-xl"
          >
            <NotifKindIcon tag={b.tag} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-extrabold text-white">
                {b.title}
              </p>
              <p className="truncate text-[11px] text-[#8B93A3]">{b.subtitle}</p>
            </div>
            <span className="shrink-0 font-mono text-[10px] text-[#38BDF8]">
              Buka
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function AdminNotificationDrawer({
  open,
  onClose,
  items,
  sidebarCollapsed,
  onTriggerTest,
}: {
  open: boolean;
  onClose: () => void;
  items: AdminNotificationItem[];
  sidebarCollapsed: boolean;
  onTriggerTest: () => void;
}) {
  const reduced = Boolean(useReducedMotion());
  const [tab, setTab] = useState<NotifTab>("all");
  const [readIds, setReadIds] = useState<Set<string>>(() => loadSet(STORAGE_READ_KEY));
  const [deletedIds, setDeletedIds] = useState<Set<string>>(() => loadSet(STORAGE_DEL_KEY));
  const [nowMs, setNowMs] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setNowMs(Date.now()), 0);
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(id);
    };
  }, [open, items.length]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const markRead = (id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveSet(STORAGE_READ_KEY, next);
      return next;
    });
  };

  const markAllRead = () => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const it of items) next.add(it.id);
      saveSet(STORAGE_READ_KEY, next);
      return next;
    });
  };

  const deleteItem = (id: string) => {
    setDeletedIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveSet(STORAGE_DEL_KEY, next);
      return next;
    });
  };

  const visibleItems = useMemo(() => {
    return items.filter((it) => {
      if (deletedIds.has(it.id)) return false;
      if (tab === "unread" && readIds.has(it.id)) return false;
      if (tab === "action" && it.needsAction === false) return false;
      return true;
    });
  }, [items, deletedIds, readIds, tab]);

  const unreadCount = useMemo(
    () => items.filter((it) => !deletedIds.has(it.id) && !readIds.has(it.id)).length,
    [items, deletedIds, readIds]
  );

  const grouped = useMemo(() => {
    const map: Record<"Hari ini" | "Kemarin" | "Lebih lama", AdminNotificationItem[]> = {
      "Hari ini": [],
      Kemarin: [],
      "Lebih lama": [],
    };
    for (const it of visibleItems) {
      map[nowMs > 0 ? getDayGroup(it.createdAtMs, nowMs) : "Hari ini"].push(it);
    }
    return (["Hari ini", "Kemarin", "Lebih lama"] as const)
      .map((label) => ({ label, rows: map[label] }))
      .filter((g) => g.rows.length > 0);
  }, [visibleItems, nowMs]);

  const handlePcDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -119 || info.velocity.x < -420) {
      onClose();
    }
  };

  const handleMobileDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 140 || info.velocity.y > 420) {
      onClose();
    }
  };

  const tabs: { key: NotifTab; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "action", label: "Perlu tindakan" },
    { key: "unread", label: "Belum dibaca" },
  ];

  const renderPanelContent = () => (
    <>
      <div className="mb-3 flex items-center justify-between border-b border-[#232A38] pb-3">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-base font-extrabold text-white">
            Notifikasi
          </h2>
          {unreadCount > 0 && (
            <motion.span
              key={unreadCount}
              initial={reduced ? false : { scale: 0.65, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={reduced ? { duration: 0.12 } : bouncy}
              className="rounded-full bg-[#F87171] px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#0B0F17]"
            >
              {unreadCount}
            </motion.span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="cursor-pointer text-[11px] font-bold text-[#38BDF8] hover:underline"
            >
              Tandai dibaca
            </button>
          )}
          <motion.button
            type="button"
            whileTap={reduced ? undefined : { scale: 0.94 }}
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-[#171E2C] px-2.5 py-1 text-xs font-bold text-[#8B93A3] hover:text-white"
          >
            Tutup
          </motion.button>
        </div>
      </div>

      {/* Sliding tab pills */}
      <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-[#0B0F17] p-1">
        {tabs.map((t) => {
          const isActive = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`relative h-8 cursor-pointer rounded-lg text-[11px] font-bold transition-colors ${
                isActive ? "text-white" : "text-[#8B93A3]"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="notif-tab"
                  transition={reduced ? { duration: 0.12 } : snappy}
                  className="absolute inset-0 rounded-lg bg-[#171E2C]"
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Development test button */}
      {process.env.NODE_ENV === "development" && (
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#232A38] pb-2.5">
          <span className="text-[10px] font-semibold text-[#8B93A3]">
            {reduced ? "Reduced motion aktif" : "Mode dev · Animasi penuh"}
          </span>
          <motion.button
            type="button"
            whileTap={reduced ? undefined : { scale: 0.95 }}
            onClick={onTriggerTest}
            className="cursor-pointer rounded-full bg-[#FFD60A]/18 px-3 py-1 text-[10px] font-extrabold text-[#FFD60A]"
          >
            Tes notifikasi
          </motion.button>
        </div>
      )}

      {/* List */}
      <div className="no-scrollbar flex-1 overflow-y-auto">
        {visibleItems.length === 0 ? (
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={reduced ? { duration: 0.15 } : smooth}
            className="flex flex-col items-center justify-center py-12 text-center"
          >
            <Kosi size={52} mood="happy" />
            <p className="mt-3 text-sm font-bold text-white">Semua sudah beres</p>
            <p className="mt-1 text-xs text-[#8B93A3]">
              Tidak ada notifikasi di tab ini.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {grouped.map((g) => (
              <div key={g.label}>
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-[#8B93A3]">
                  {g.label}
                </p>
                <AnimatePresence initial={false}>
                  {g.rows.map((item, idx) => (
                    <SwipeableNotifRow
                      key={item.id}
                      item={item}
                      index={idx}
                      nowMs={nowMs}
                      isRead={readIds.has(item.id)}
                      reduced={reduced}
                      onMarkRead={markRead}
                      onDelete={deleteItem}
                      onAction={(it) => {
                        onClose();
                        it.onClick();
                      }}
                    />
                  ))}
                </AnimatePresence>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Static blur layer — ONLY opacity is animated */}
          <motion.div
            key="notif-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduced ? { duration: 0.12 } : { duration: 0.24 }}
            onClick={onClose}
            className="fixed inset-0 z-[30] bg-black/50 backdrop-blur-[4px]"
          />

          {/* PC Drawer: slides from BEHIND the right edge of sidebar (z-[35] < sidebar z-[40]) */}
          <motion.aside
            key="notif-pc-drawer"
            initial={reduced ? { opacity: 0 } : { x: "-100%" }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: "-100%" }}
            transition={reduced ? { duration: 0.14 } : smooth}
            drag={reduced ? false : "x"}
            dragConstraints={{ left: -340, right: 0 }}
            dragElastic={{ left: 0.2, right: 0 }}
            onDragEnd={handlePcDragEnd}
            style={{ left: sidebarCollapsed ? 72 : 220 }}
            className="fixed top-0 z-[35] hidden h-dvh w-[340px] flex-col border-r border-[#232A38] bg-[#121722] p-5 shadow-2xl md:flex"
          >
            {renderPanelContent()}
          </motion.aside>

          {/* HP Bottom Sheet */}
          <motion.aside
            key="notif-mobile-sheet"
            initial={reduced ? { opacity: 0 } : { y: "100%" }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: "100%" }}
            transition={reduced ? { duration: 0.14 } : smooth}
            drag={reduced ? false : "y"}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.45 }}
            onDragEnd={handleMobileDragEnd}
            className="fixed inset-x-0 bottom-0 z-[130] flex max-h-[82dvh] flex-col rounded-t-[24px] border-t border-[#232A38] bg-[#121722] px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] md:hidden"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-white/20" />
            {renderPanelContent()}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
