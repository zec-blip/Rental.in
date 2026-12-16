"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import GooeyNav, { type GooeyNavItem } from "@/components/ui/GooeyNav";
import { Skeleton } from "@/components/ui/Skeleton";
import { useTheme } from "@/components/ui/ThemeProvider";
import { KOSI_AVATARS } from "@/data/seed";
import { useVenue } from "@/lib/realtime/VenueProvider";
import { Kosi } from "@/components/ui/Kosi";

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
  lobby: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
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
};

const DESKTOP_ITEMS: GooeyNavItem[] = [
  { label: "Beranda", href: "/", icon: NavIcons.home },
  { label: "Denah Live", href: "/denah", icon: NavIcons.map },
  { label: "Game", href: "/game", icon: NavIcons.game },
  { label: "Lobi", href: "/lobi/baru", icon: NavIcons.lobby },
  { label: "Admin", href: "/admin", icon: NavIcons.admin },
];

const MOBILE_ITEMS: GooeyNavItem[] = [
  { label: "Home", href: "/", icon: NavIcons.home },
  { label: "Denah", href: "/denah", icon: NavIcons.map },
  { label: "Game", href: "/game", icon: NavIcons.game },
  { label: "Lobi", href: "/lobi/baru", icon: NavIcons.lobby },
  { label: "Akun", href: "/akun", icon: NavIcons.account },
];

function getActiveIndex(pathname: string, items: GooeyNavItem[]): number {
  const idx = items.findIndex((item) => {
    if (!item.href) return false;
    if (item.href === "/") return pathname === "/";
    const base = item.href.split("/").slice(0, 2).join("/");
    return pathname.startsWith(base);
  });
  return idx >= 0 ? idx : 0;
}

function DesktopGooeyNav({ theme }: { theme: "dark" | "light" }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeIndex = getActiveIndex(pathname, DESKTOP_ITEMS);

  return (
    <div className="pointer-events-auto hidden justify-self-center md:flex">
      <GooeyNav
        items={DESKTOP_ITEMS}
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

function MobileGooeyDock({ theme }: { theme: "dark" | "light" }) {
  const pathname = usePathname();
  const router = useRouter();
  const activeIndex = getActiveIndex(pathname, MOBILE_ITEMS);

  return (
    <div className="fixed bottom-3 left-3 right-3 z-40 flex justify-center md:hidden">
      <GooeyNav
        items={MOBILE_ITEMS}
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
  return (
    <div
      aria-hidden="true"
      className="fixed bottom-3 left-3 right-3 z-40 flex justify-center md:hidden"
    >
      <div
        className="flex items-center gap-1.5 rounded-full px-2 py-1.5 backdrop-blur-md"
        style={{
          backgroundColor: "rgba(38, 35, 46, 0.56)",
        }}
      >
        {MOBILE_ITEMS.map((item) => (
          <Skeleton key={item.label} className="h-8 w-14 rounded-full" />
        ))}
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  const { currentUser } = useVenue();
  const [navReady, setNavReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setNavReady(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const userAvatar =
    KOSI_AVATARS.find((a) => a.id === currentUser.avatar) ?? KOSI_AVATARS[0];

  return (
    <div className="min-h-dvh flex flex-col">
      {/* Minimalist Floating Transparent Top Bar with GooeyNav on PC */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-40 bg-transparent">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr]">
          <Link href="/" className="pointer-events-auto flex items-center gap-2.5 justify-self-start">
            <Kosi size={32} mood="happy" />
            <span className="font-display text-base sm:text-lg">
              Rental.in
            </span>
          </Link>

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
              onClick={toggleTheme}
              aria-label="Ganti tema"
              className="flex h-8 w-8 items-center justify-center rounded-full border text-xs"
              style={{
                backgroundColor: "var(--paper-card)",
                borderColor: "var(--border-ink)",
              }}
            >
              {theme === "dark" ? (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
            </button>

            <Link
              href="/akun"
              aria-label="Profil akun"
              className="flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--paper-card)",
                borderColor: "var(--border-ink)",
              }}
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full overflow-hidden"
                style={{ backgroundColor: userAvatar.bg }}
              >
                <Kosi
                  size={20}
                  bg={userAvatar.bg}
                  eyeColor={userAvatar.eye}
                  mood="happy"
                />
              </span>
              <span className="max-w-[90px] truncate">
                {currentUser.nickname}
              </span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 pt-16 pb-24 md:pb-8">{children}</main>

      {/* Mobile GooeyNav Bottom Dock */}
      {navReady ? (
        <Suspense fallback={<MobileNavSkeleton />}>
          <MobileGooeyDock theme={theme} />
        </Suspense>
      ) : (
        <MobileNavSkeleton />
      )}
    </div>
  );
}
