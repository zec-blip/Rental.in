"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import GooeyNav, { type GooeyNavItem } from "@/components/ui/GooeyNav";
import LightRays from "@/components/ui/LightRays";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTheme } from "@/components/ui/ThemeProvider";
import { Kosi } from "@/components/ui/Kosi";
import { TalFoodMascot } from "@/components/ui/TalFoodMascot";

const NavIcons = {
  home: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  ),
  map: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16M15 4v16M3 12h18" />
    </svg>
  ),
  game: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 11h4M8 9v4M15 12h.01M18 10h.01" />
      <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5Z" />
    </svg>
  ),
  admin: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    </svg>
  ),
  account: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </svg>
  ),
  food: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </svg>
  ),
  cart: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  ),
};

const DESKTOP_ITEMS: GooeyNavItem[] = [
  { label: "Beranda", href: "/", icon: NavIcons.home },
  { label: "Denah Live", href: "/denah", icon: NavIcons.map },
  { label: "Game", href: "/game", icon: NavIcons.game },
  { label: "Pesanan", href: "/akun", icon: NavIcons.account },
];

const MOBILE_ITEMS: GooeyNavItem[] = [
  { label: "Home", href: "/", icon: NavIcons.home },
  { label: "Denah", href: "/denah", icon: NavIcons.map },
  { label: "Game", href: "/game", icon: NavIcons.game },
  { label: "Pesanan", href: "/akun", icon: NavIcons.account },
];

const TALFOOD_DESKTOP_ITEMS: GooeyNavItem[] = [
  { label: "Home", href: "/", icon: NavIcons.home },
  { label: "Warung", href: "/makanan", icon: NavIcons.food },
  { label: "Keranjang", href: "/makanan?tab=keranjang", icon: NavIcons.cart },
  { label: "Pesanan", href: "/akun?tab=talfood", icon: NavIcons.account },
];

const TALFOOD_MOBILE_ITEMS: GooeyNavItem[] = [
  { label: "Home", href: "/", icon: NavIcons.home },
  { label: "Warung", href: "/makanan", icon: NavIcons.food },
  { label: "Keranjang", href: "/makanan?tab=keranjang", icon: NavIcons.cart },
  { label: "Pesanan", href: "/akun?tab=talfood", icon: NavIcons.account },
];

function getActiveIndex(
  pathname: string,
  items: GooeyNavItem[],
  tabParam?: string | null
): number {
  if (pathname.startsWith("/makanan") && items === TALFOOD_DESKTOP_ITEMS) {
    return tabParam === "keranjang" ? 2 : 1;
  }
  if (pathname.startsWith("/makanan") && items === TALFOOD_MOBILE_ITEMS) {
    return tabParam === "keranjang" ? 2 : 1;
  }
  const idx = items.findIndex((item) => {
    if (!item.href) return false;
    if (item.href === "/") return pathname === "/";
    const base = item.href.split("?")[0].split("/").slice(0, 2).join("/");
    return pathname.startsWith(base);
  });
  return idx >= 0 ? idx : 0;
}

function DesktopGooeyNav({
  theme,
}: {
  theme: "dark" | "light";
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const navItems = pathname.startsWith("/makanan")
    ? TALFOOD_DESKTOP_ITEMS
    : DESKTOP_ITEMS;
  const activeIndex = getActiveIndex(pathname, navItems, searchParams.get("tab"));

  return (
    <div className="pointer-events-auto hidden justify-self-center md:flex">
      <GooeyNav
        items={navItems}
        activeIndex={activeIndex}
        theme={theme}
        size="lg"
        color={theme === "dark" ? "#38bdf8" : "#1e3fd8"}
        colors={["#38bdf8", "#a5d8ff", "#1e3fd8"]}
        onChange={(_, item) => {
          if (item.href) router.push(item.href);
        }}
      />
    </div>
  );
}

function MobileGooeyDock({
  theme,
}: {
  theme: "dark" | "light";
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const navItems = pathname.startsWith("/makanan")
    ? TALFOOD_MOBILE_ITEMS
    : MOBILE_ITEMS;
  const activeIndex = getActiveIndex(pathname, navItems, searchParams.get("tab"));

  const dock = (
    <div
      className="mobile-dock-portal z-40 flex justify-center md:hidden"
      style={{
        position: "fixed",
        top: "auto",
        bottom: "calc(1.35rem + env(safe-area-inset-bottom, 0px))",
        left: "0.75rem",
        right: "0.75rem",
      }}
    >
      <GooeyNav
        items={navItems}
        activeIndex={activeIndex}
        theme={theme}
        size="sm"
        className="gooey-nav--mobile-dock"
        color={theme === "dark" ? "#38bdf8" : "#1e3fd8"}
        colors={["#38bdf8", "#a5d8ff", "#1e3fd8"]}
        onChange={(_, item) => {
          if (item.href) router.push(item.href);
        }}
      />
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(dock, document.body);
  }
  return dock;
}

function DesktopNavSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="hidden items-center gap-1.5 rounded-full px-2 py-1.5 backdrop-blur-md md:flex"
      style={{
        backgroundColor: "rgba(38, 35, 46, 0.48)",
      }}
    >
      {DESKTOP_ITEMS.map((item, idx) => (
        <Skeleton
          key={item.label}
          className={`h-9 rounded-full ${idx === 0 ? "w-28" : "w-24"}`}
        />
      ))}
    </div>
  );
}

function MobileNavSkeleton() {
  const skeleton = (
    <div
      aria-hidden="true"
      className="mobile-dock-skeleton z-40 flex justify-center md:hidden"
      style={{
        position: "fixed",
        top: "auto",
        bottom: "calc(1.35rem + env(safe-area-inset-bottom, 0px))",
        left: "0.75rem",
        right: "0.75rem",
      }}
    >
      <div
        className="flex items-center gap-2 rounded-full px-3 py-2 backdrop-blur-md"
        style={{
          backgroundColor: "rgba(38, 35, 46, 0.56)",
        }}
      >
        {MOBILE_ITEMS.map((item) => (
          <Skeleton key={item.label} className="h-10 w-16 rounded-full" />
        ))}
      </div>
    </div>
  );

  if (typeof document !== "undefined") {
    return createPortal(skeleton, document.body);
  }
  return skeleton;
}

function SubpageLightRays({ theme }: { theme: "dark" | "light" }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [homeTop, setHomeTop] = useState<number | null>(null);

  useEffect(() => {
    if (!isHome) return;

    const measure = () => {
      const el = document.querySelector<HTMLElement>("[data-pricelist-section]");
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const docTop = rect.top + window.scrollY;
      if (docTop > 0) setHomeTop(Math.round(docTop));
    };

    measure();
    const el = document.querySelector<HTMLElement>("[data-pricelist-section]");
    const ro =
      el && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(measure)
        : null;
    if (el && ro) ro.observe(el);
    const timeoutId = window.setTimeout(measure, 400);
    window.addEventListener("resize", measure, { passive: true });
    return () => {
      window.clearTimeout(timeoutId);
      ro?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [isHome]);

  if (isHome) {
    const topPx = (homeTop ?? 620) - 240;
    return (
      <div
        className="public-app-rays pointer-events-none absolute -inset-x-12 z-0 overflow-hidden"
        style={{
          top: `${topPx}px`,
          height: "2050px",
          maskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.06) 8%, rgba(0,0,0,0.35) 16%, rgba(0,0,0,0.85) 24%, black 32%, black 72%, rgba(0,0,0,0.55) 85%, rgba(0,0,0,0.15) 94%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.06) 8%, rgba(0,0,0,0.35) 16%, rgba(0,0,0,0.85) 24%, black 32%, black 72%, rgba(0,0,0,0.55) 85%, rgba(0,0,0,0.15) 94%, transparent 100%)",
        }}
      >
        <LightRays
          raysOrigin="top-center"
          raysColor="#7FE3FF"
          raysSpeed={0.5}
          lightSpread={2.8}
          rayLength={6.2}
          fadeDistance={3.0}
          glow={0.92}
          haze={0.62}
          followMouse
          mouseInfluence={0.1}
          rayDensity={1.45}
          raySharpness={0.28}
          atmosphere={0.75}
          distortion={0.12}
          lightMode={theme === "light"}
          opacity={0.75}
        />
      </div>
    );
  }

  return (
    <div
      className="public-app-rays pointer-events-none fixed inset-0 z-0"
    >
      <LightRays
        raysOrigin="top-center"
        raysColor="#7FE3FF"
        raysSpeed={0.5}
        lightSpread={2.4}
        rayLength={4.2}
        fadeDistance={1.7}
        glow={0.75}
        haze={0.5}
        followMouse
        mouseInfluence={0.1}
        rayDensity={1.4}
        raySharpness={0.28}
        atmosphere={0.7}
        distortion={0.12}
        lightMode={theme === "light"}
        opacity={0.5}
      />
    </div>
  );
}

function AppShellBrandLink() {
  const pathname = usePathname();
  const isFoodRoute = pathname.startsWith("/makanan");

  return (
    <Link
      href={isFoodRoute ? "/makanan" : "/"}
      className="pointer-events-auto flex items-center gap-2.5 justify-self-start"
    >
      {isFoodRoute ? (
        <>
          <TalFoodMascot size={32} />
          <span className="font-display text-base sm:text-lg">
            Tal.Food
          </span>
        </>
      ) : (
        <>
          <Kosi size={32} mood="happy" />
          <span className="font-display text-base sm:text-lg">
            Rental.in
          </span>
        </>
      )}
    </Link>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const [navReady, setNavReady] = useState(false);
  const [isAdminDom, setIsAdminDom] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (document.querySelector("[data-admin-root]")) {
        setIsAdminDom(true);
        return;
      }
      setNavReady(true);
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sidebarOpen]);

  return (
    <div className="relative min-h-dvh flex flex-col overflow-x-clip">
      {navReady && !isAdminDom && (
        <Suspense fallback={null}>
          <SubpageLightRays theme={theme} />
        </Suspense>
      )}
      {/* Minimalist Floating Transparent Top Bar with GooeyNav on PC */}
      <header className="public-app-header pointer-events-none fixed top-0 left-0 right-0 z-40 bg-transparent">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
          <Suspense
            fallback={
              <Link
                href="/"
                className="pointer-events-auto flex items-center gap-2.5 justify-self-start"
              >
                <Kosi size={32} mood="happy" />
                <span className="font-display text-base sm:text-lg">
                  Rental.in
                </span>
              </Link>
            }
          >
            <AppShellBrandLink />
          </Suspense>

          {navReady ? (
            <Suspense fallback={<DesktopNavSkeleton />}>
              <DesktopGooeyNav theme={theme} />
            </Suspense>
          ) : (
            <DesktopNavSkeleton />
          )}

          <div className="pointer-events-auto flex items-center gap-2 justify-self-end">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Menu lainnya"
              aria-expanded={sidebarOpen}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#13151C]/85 text-slate-200 backdrop-blur-md transition-colors hover:border-white/25 hover:text-white"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <circle cx="12" cy="5" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="12" cy="19" r="2" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Animated Sidebar Drawer on Right (Portal to body, slow blur fade-in + smooth slide) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div
                key="sidebar-backdrop"
                initial={{
                  backgroundColor: "rgba(0, 0, 0, 0)",
                  backdropFilter: "blur(0px)",
                }}
                animate={{
                  backgroundColor: "rgba(0, 0, 0, 0.48)",
                  backdropFilter: "blur(10px)",
                }}
                exit={{
                  backgroundColor: "rgba(0, 0, 0, 0)",
                  backdropFilter: "blur(0px)",
                }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 z-[100] flex justify-end"
              >
                <motion.aside
                  key="sidebar-panel"
                  initial={{ x: "100%", opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{
                    x: "100%",
                    opacity: 0,
                    transition: { duration: 0.42, ease: [0.22, 1, 0.36, 1] },
                  }}
                  transition={{
                    duration: 0.58,
                    delay: 0.14,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={(e) => e.stopPropagation()}
                  aria-label="Menu samping"
                  style={{ backgroundColor: "#0F131C" }}
                  className="fixed inset-y-0 right-0 ml-auto flex h-full w-72 max-w-[82vw] flex-col justify-between border-l border-white/10 px-6 py-6 text-[#F8FAFC] shadow-2xl"
                >
                  <motion.div
                    initial={{ opacity: 0, filter: "blur(6px)" }}
                    animate={{ opacity: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, filter: "blur(4px)" }}
                    transition={{
                      duration: 0.48,
                      delay: 0.24,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                      <div className="flex items-center gap-2.5">
                        <Kosi size={28} mood="happy" />
                        <span className="font-display text-base">Rental.in</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Tutup menu"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white/5 text-xs font-bold text-slate-400 transition-colors hover:bg-white/15 hover:text-white"
                      >
                        ✕
                      </button>
                    </div>

                    <nav
                      className="mt-6 space-y-1.5"
                      onMouseLeave={() => setHoveredNav(null)}
                    >
                      <Link
                        href="/"
                        onMouseEnter={() => setHoveredNav("/")}
                        onClick={() => setSidebarOpen(false)}
                        className="relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-white transition-colors"
                      >
                        {hoveredNav === "/" && (
                          <motion.span
                            layoutId="sidebar-hover-pill"
                            transition={{
                              type: "spring",
                              stiffness: 500,
                              damping: 40,
                            }}
                            className="absolute inset-0 rounded-xl bg-white/[0.08]"
                          />
                        )}
                        <Kosi size={20} mood="happy" className="relative z-10 shrink-0" />
                        <span className="relative z-10">Rental.in</span>
                      </Link>

                      <Link
                        href="/makanan"
                        onMouseEnter={() => setHoveredNav("/makanan")}
                        onClick={() => setSidebarOpen(false)}
                        className="relative flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-white transition-colors"
                      >
                        {hoveredNav === "/makanan" && (
                          <motion.span
                            layoutId="sidebar-hover-pill"
                            transition={{
                              type: "spring",
                              stiffness: 500,
                              damping: 40,
                            }}
                            className="absolute inset-0 rounded-xl bg-white/[0.08]"
                          />
                        )}
                        <TalFoodMascot size={22} className="relative z-10 shrink-0" />
                        <span className="relative z-10">Tal.Food</span>
                        <span className="relative z-10 ml-auto rounded-full bg-[#FDE047]/15 px-2 py-0.5 text-[10px] font-bold text-[#FDE047]">
                          Baru
                        </span>
                      </Link>
                    </nav>
                  </motion.div>

                  <div className="space-y-0.5 text-[11px] text-slate-500">
                    <p className="font-semibold text-slate-400">Rental.in Studio</p>
                    <p>Sen–Jum · 10.20 – 21.00 WIB</p>
                    <p>Sab–Min · 14.00 – 00.00 WIB</p>
                  </div>
                </motion.aside>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}

      <main className="public-app-main relative z-10 flex-1 pt-16 pb-24 md:pb-8">{children}</main>

      {/* Mobile GooeyNav Bottom Dock */}
      {!isAdminDom &&
        (navReady ? (
          <Suspense fallback={<MobileNavSkeleton />}>
            <MobileGooeyDock theme={theme} />
          </Suspense>
        ) : (
          <MobileNavSkeleton />
        ))}
    </div>
  );
}
