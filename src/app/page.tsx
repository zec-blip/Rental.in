"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FloorMap } from "@/components/denah/FloorMap";
import { StationSheet } from "@/components/denah/StationSheet";
import { GameCarousel } from "@/components/game/GameCarousel";
import AnimatedContent from "@/components/ui/AnimatedContent";
import FoldText from "@/components/ui/FoldText";
import GradientASCII from "@/components/ui/GradientASCII";
import { HomeSkeleton } from "@/components/ui/HomeSkeleton";
import RotatingText from "@/components/ui/RotatingText";
import ShapeWaves from "@/components/ui/ShapeWaves";
import SpecularButton from "@/components/ui/SpecularButton";
import SplitText from "@/components/ui/SplitText";
import { useTheme } from "@/components/ui/ThemeProvider";
import { formatRupiah } from "@/lib/domain/codes";
import { useVenue } from "@/lib/realtime/VenueProvider";

const ASCII_COLORS = ["#1e3fd8", "#f6f8ff", "#a5d8ff", "#38bdf8"];
const ROTATING_TEXTS = [
  "sebelum berangkat.",
  "langsung dari ponsel.",
  "tanpa perlu antre.",
];

const FAQS = [
  {
    q: "Apakah harus bayar DP online dulu?",
    a: "Tidak perlu. Kunci meja untuk dapat kode booking 6 huruf, lalu bayar langsung di kasir saat datang (tunai atau QRIS).",
  },
  {
    q: "Bagaimana cara kerja Lobi Main?",
    a: "Pilih game dan jam, bagikan kode atau link ke teman. Saat kuorum siap terpenuhi, host tinggal tekan Kunci Meja dan semua anggota langsung dapat tiket.",
  },
  {
    q: "Kalau semua meja penuh bagaimana?",
    a: "Masuk antrean langsung dari denah. Begitu ada meja selesai, antrean teratas otomatis mendapat tahanan 5 menit.",
  },
];

export default function HomePage() {
  const { theme } = useTheme();
  const { nowMs, games, getComputedStates } = useVenue();
  const states = getComputedStates();
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    null
  );
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let hideTimer: ReturnType<typeof setTimeout> | null = null;

    const waitFonts =
      typeof document !== "undefined" && document.fonts?.ready
        ? Promise.race([
            document.fonts.ready,
            new Promise<void>((resolve) => setTimeout(resolve, 180)),
          ])
        : Promise.resolve();

    waitFonts.then(() => {
      if (cancelled) return;
      requestAnimationFrame(() => {
        if (cancelled) return;
        setReady(true);
        hideTimer = setTimeout(() => {
          if (!cancelled) setShowSkeleton(false);
        }, 650);
      });
    });

    return () => {
      cancelled = true;
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, []);

  const selectedState =
    states.find((s) => s.station.id === selectedStationId) ?? null;

  return (
    <div className="relative">
      {showSkeleton && (
        <div
          className={`transition-opacity duration-600 ease-out will-change-[opacity] ${
            ready
              ? "pointer-events-none fixed inset-x-0 top-16 z-30 opacity-0"
              : "relative z-30 opacity-100"
          }`}
        >
          <HomeSkeleton />
        </div>
      )}

      <div
        className={`space-y-14 transition-opacity duration-500 ease-out ${
          ready ? "opacity-100" : "pointer-events-none absolute inset-x-0 top-0 opacity-0"
        }`}
      >
      {/* Hero with GradientASCII + RotatingText + SplitText */}
      <section className="relative -mt-16 overflow-hidden pt-24 pb-8 sm:pt-28 sm:pb-10">
        <div className="pointer-events-none absolute inset-0 z-0 opacity-75">
          <GradientASCII
            colors={ASCII_COLORS}
            shape="horizon"
            characters=" =+xX0S8#@"
            cellSize={18}
            density={0.8}
            lightMode={theme === "light"}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="font-display flex flex-col items-center justify-center gap-y-2.5 text-4xl leading-[1.08] sm:text-5xl lg:text-6xl">
              <FoldText
                text="Cek meja kosong"
                foldStyle="blinds"
                splitBy="char"
                hinge="top"
                trigger="loop"
                foldAngle={90}
                duration={1.1}
                stagger={0.045}
                staggerFrom="center"
                ease="expo.out"
                loopDelay={2.4}
                hoverRefold={true}
                refoldRadius={140}
                refoldAngle={55}
                perspective={520}
                creaseShading={0.78}
                fontSize="clamp(2.2rem, 5.5vw, 3.85rem)"
                fontWeight={800}
                color={theme === "dark" ? "#E0F2FE" : "#0F172A"}
                className="font-display tracking-tight drop-shadow-[0_6px_28px_rgba(56,189,248,0.35)]"
              />
              <RotatingText
                texts={ROTATING_TEXTS}
                effect="slide"
                direction="up"
                highlight
                highlightColor="#38bdf8"
                staggerFrom="last"
                staggerDuration={0.025}
                splitLevelClassName="overflow-hidden pb-0.5"
                rotationInterval={2600}
              />
            </h1>

            <div className="mt-4 flex justify-center">
              <SplitText
                text="Rental.in adalah tempat rental PS4 dan PS5 dengan ruang Reguler dan VIP, ditambah meja board game. Status setiap meja dapat dilihat langsung dari ponsel, dan teman bisa diajak bermain melalui satu tautan."
                tag="p"
                effect="blur"
                splitType="words"
                delay={30}
                duration={0.85}
                trigger="load"
                textAlign="center"
                className="max-w-xl text-sm leading-relaxed sm:text-base"
                color={theme === "dark" ? "#E2E8F0" : "#1E293B"}
              />
            </div>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/denah"
                className="sticker-btn inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-bold text-[#0B0C10] sm:w-auto"
                style={{ backgroundColor: "#F8FAFC" }}
              >
                Lihat Meja Kosong →
              </Link>
              <Link
                href="/lobi/baru"
                className="sticker-btn inline-flex w-full items-center justify-center rounded-full px-6 py-3 text-sm font-semibold backdrop-blur-md sm:w-auto"
                style={{
                  backgroundColor: "rgba(19, 21, 28, 0.72)",
                  color: "#F8FAFC",
                }}
              >
                Buat Lobi Bermain
              </Link>
            </div>
          </div>

          {/* Infinite Looping Fanned Game Cards */}
          <div className="mt-10 sm:mt-12">
            <GameCarousel games={games} />
          </div>
        </div>
      </section>

      <div className="relative -mb-24 overflow-hidden md:-mb-8">
        <div
          className="pointer-events-none absolute inset-0 z-0 opacity-35"
          style={{
            WebkitMaskImage:
              "linear-gradient(to bottom, transparent 0%, black 120px, black calc(100% - 140px), transparent 100%)",
            maskImage:
              "linear-gradient(to bottom, transparent 0%, black 120px, black calc(100% - 140px), transparent 100%)",
          }}
        >
          <ShapeWaves
            shapes="mixed"
            cellSize={14}
            dotSize={0.55}
            color={theme === "dark" ? "#26436E" : "#94A3B8"}
            hoverColor={theme === "dark" ? "#38BDF8" : "#1E3FD8"}
            backgroundColor={theme === "dark" ? "#0B0C10" : "#F6F7F9"}
            speed={1}
            scale={1.1}
            contrast={1.05}
            brightness={0.38}
            fade={0.14}
            interactive={true}
            splashRadius={52}
            splashStrength={0.45}
            glow={0.25}
            intro={true}
            introDuration={1.4}
          />
        </div>

        <div className="relative z-10 space-y-14 pt-2 pb-28 md:pb-16">
          {/* Pilihan Ruang & Tarif */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: "Lantai 1 · Reguler PS4 (10 Unit)",
              price: 8000,
              unit: "/jam",
              detail:
                "10 layar lesehan nyaman dengan bantal duduk.",
              cta: "Pilih Reguler →",
              accent: "#38BDF8",
            },
            {
              title: "Lantai 2 · VIP Room PS5 (4 Ruang)",
              price: 20000,
              unit: "/jam",
              detail:
                "Ruang privat ber-AC khusus PS5, TV besar, sofa empuk.",
              cta: "Booking VIP →",
              accent: "#818CF8",
            },
            {
              title: "Lantai 1 · Board Game (6 Meja)",
              price: 15000,
              unit: "/meja/jam",
              detail:
                "6 meja besar, akses semua koleksi papan permainan.",
              cta: "Pilih Meja →",
              accent: "#34D399",
            },
          ].map((tier, idx) => (
            <AnimatedContent
              key={tier.title}
              distance={28}
              direction="vertical"
              duration={0.75}
              delay={idx * 0.08}
              ease="power2.out"
              blur={0}
              threshold={0.1}
              once={false}
            >
              <div className="sticker-box flex h-full flex-col justify-between rounded-3xl p-6">
                <div>
                  <h3 className="text-base font-bold">{tier.title}</h3>
                  <p className="font-mono-num mt-2 text-2xl font-bold text-[#38BDF8]">
                    {formatRupiah(tier.price)}
                    <span
                      className="text-xs font-normal"
                      style={{ color: "var(--ink-muted)" }}
                    >
                      {tier.unit}
                    </span>
                  </p>
                  <p
                    className="mt-2 text-xs leading-relaxed sm:text-sm"
                    style={{ color: "var(--ink-muted)" }}
                  >
                    {tier.detail}
                  </p>
                </div>
                <div className="mt-5">
                  <SpecularButton
                    href="/denah"
                    accentColor={tier.accent}
                    radius={14}
                    className="w-full"
                  >
                    {tier.cta}
                  </SpecularButton>
                </div>
              </div>
            </AnimatedContent>
          ))}
        </div>
      </section>

      {/* Live Floor Map */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
              Live Floor Map
            </p>
            <SplitText
              text="Ketuk Meja untuk Kunci Slot"
              tag="h2"
              effect="rise"
              splitType="words"
              delay={45}
              duration={0.9}
              textAlign="left"
              className="font-display mt-1 text-2xl sm:text-3xl"
            />
          </div>
          <Link
            href="/denah"
            className="text-xs font-bold underline"
            style={{ color: "var(--ink-muted)" }}
          >
            Buka Denah Layar Penuh →
          </Link>
        </div>

        <AnimatedContent
          distance={28}
          direction="vertical"
          duration={0.8}
          ease="power2.out"
          blur={0}
          threshold={0.1}
          once={false}
        >
          <div className="sticker-box rounded-3xl p-3 sm:p-5">
            <FloorMap
              states={states}
              selectedStationId={selectedStationId}
              onSelectStation={setSelectedStationId}
              compact
            />
          </div>
        </AnimatedContent>
      </section>

      {/* FAQ & Lokasi */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <SplitText
              text="Pertanyaan Umum"
              tag="h2"
              effect="rise"
              splitType="words"
              delay={45}
              duration={0.85}
              textAlign="left"
              className="font-display text-2xl"
            />
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <AnimatedContent
                  key={faq.q}
                  distance={20}
                  direction="vertical"
                  duration={0.7}
                  delay={idx * 0.06}
                  ease="power2.out"
                  blur={0}
                  threshold={0.1}
                  once={false}
                >
                  <div className="sticker-box rounded-2xl p-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full items-center justify-between gap-3 text-left text-sm font-bold"
                    >
                      <span>{faq.q}</span>
                      <span
                        className={`font-mono-num inline-block text-lg leading-none transition-transform duration-300 ease-out ${
                          isOpen ? "rotate-45 text-[#38BDF8]" : "rotate-0"
                        }`}
                      >
                        +
                      </span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key="answer"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.36,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="overflow-hidden"
                        >
                          <p
                            className="pt-2.5 text-xs leading-relaxed sm:text-sm"
                            style={{ color: "var(--ink-muted)" }}
                          >
                            {faq.a}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </AnimatedContent>
              );
            })}
          </div>

          <AnimatedContent
            distance={24}
            direction="vertical"
            duration={0.75}
            ease="power2.out"
            blur={0}
            threshold={0.1}
            once={false}
            className="lg:col-span-5"
          >
            <div className="flex h-full flex-col justify-center py-2 lg:pl-4">
              <p className="text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                Lokasi & Jam Buka
              </p>
              <SplitText
                text="Rental.in Studio"
                tag="h3"
                effect="rise"
                splitType="chars"
                delay={30}
                duration={0.8}
                textAlign="left"
                className="font-display mt-2 text-2xl"
              />
              <p
                className="mt-2.5 text-sm leading-relaxed"
                style={{ color: "var(--ink-muted)" }}
              >
                Jl. Senopati Raya No. 48, Distrik Selatan, Kota Nirmala.
              </p>
              <p className="font-mono-num mt-3 text-sm font-bold">
                Senin – Jumat · 10.20 – 21.00 WIB
              </p>
            </div>
          </AnimatedContent>
        </div>
      </section>
        </div>
      </div>

      <StationSheet
        state={selectedState}
        slotStartMs={nowMs}
        onClose={() => setSelectedStationId(null)}
      />
      </div>
    </div>
  );
}
