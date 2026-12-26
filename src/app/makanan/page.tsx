"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  FOOD_MENU,
  FOOD_SHOPS,
  type FoodItem,
  type FoodShop,
  type FoodVisualCategory,
} from "@/data/foodMenu";
import { formatRupiah } from "@/lib/domain/codes";
import { useVenue } from "@/lib/realtime/VenueProvider";

type MenuFilterKey = "semua" | FoodVisualCategory;

const VISUAL_CATEGORIES: { key: MenuFilterKey; label: string }[] = [
  { key: "semua", label: "Semua" },
  { key: "mie", label: "Mie" },
  { key: "nasi", label: "Nasi Goreng" },
  { key: "kentang", label: "Kentang" },
  { key: "roti", label: "Roti Bakar" },
  { key: "ayam", label: "Ayam" },
  { key: "dimsum", label: "Dimsum" },
  { key: "camilan", label: "Camilan" },
  { key: "es-teh", label: "Es Teh" },
  { key: "kopi", label: "Kopi" },
  { key: "minuman", label: "Minuman" },
  { key: "paket", label: "Paket" },
];

function FoodCategorySvg({
  kind,
  tick,
  reduced,
}: {
  kind: MenuFilterKey;
  tick: number;
  reduced: boolean;
}) {
  const play = tick > 0 && !reduced;
  const key = `${kind}-${tick}`;

  switch (kind) {
    case "mie":
      // Sumpit turun, mengangkat mie yang melar, lalu jatuh "plup" ke mangkuk
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.g
            style={{ transformOrigin: "32px 32px" }}
            animate={
              play
                ? { y: [0, 4, -10, -10, 3, -1, 0], scaleY: [1, 0.88, 1.18, 1.15, 0.85, 1.04, 1] }
                : undefined
            }
            transition={{ duration: 0.85, times: [0, 0.16, 0.4, 0.56, 0.76, 0.9, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M16 29C20 19 26 19 29 28C32 17 40 17 43 28C46 20 50 22 51 29" stroke="#FFD60A" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M22 28V35M31 27V35M40 28V35" stroke="#FFD60A" strokeWidth="3.2" strokeLinecap="round" />
          </motion.g>
          <motion.g
            style={{ transformOrigin: "40px 14px" }}
            animate={play ? { y: [0, 8, -9, -9, 2, 0], rotate: [0, -6, 6, 4, 0, 0] } : undefined}
            transition={{ duration: 0.85, times: [0, 0.18, 0.4, 0.56, 0.78, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M20 12L46 19M20 19L46 12" stroke="#0B0F17" strokeWidth="3.2" strokeLinecap="round" />
          </motion.g>
          <motion.g
            style={{ transformOrigin: "32px 46px" }}
            animate={
              play
                ? { scaleX: [1, 1.08, 0.96, 1, 1.1, 0.96, 1], scaleY: [1, 0.92, 1.05, 1, 0.9, 1.04, 1] }
                : undefined
            }
            transition={{ duration: 0.85, times: [0, 0.16, 0.4, 0.56, 0.76, 0.9, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M12 31H52C52 44 43.2 53 32 53C20.8 53 12 44 12 31Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
            <path d="M22 41H42" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          </motion.g>
        </svg>
      );

    case "nasi":
      // Gambar ulang: wajan bergagang, gundukan nasi, telur ceplok di atas
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          {/* Butiran nasi terlempar melengkung lalu jatuh lagi */}
          <motion.circle
            cx="22" cy="30" r="2.2" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="1.4"
            animate={play ? { y: [0, 0, -18, -14, 0], x: [0, 0, -6, -3, 0], opacity: [0, 0, 1, 1, 0] } : { opacity: 0 }}
            transition={{ duration: 0.82, times: [0, 0.18, 0.5, 0.74, 1], ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.circle
            cx="36" cy="28" r="2.4" fill="#FFD60A" stroke="#0B0F17" strokeWidth="1.4"
            animate={play ? { y: [0, 0, -21, -12, 0], x: [0, 0, 7, 3, 0], opacity: [0, 0, 1, 1, 0] } : { opacity: 0 }}
            transition={{ duration: 0.82, times: [0, 0.2, 0.52, 0.76, 1], ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.circle
            cx="28" cy="27" r="2" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="1.4"
            animate={play ? { y: [0, 0, -15, -10, 0], x: [0, 0, -2, -1, 0], opacity: [0, 0, 1, 1, 0] } : { opacity: 0 }}
            transition={{ duration: 0.82, times: [0, 0.22, 0.54, 0.78, 1], ease: [0.22, 1, 0.36, 1] }}
          />
          {/* Wajan bergagang + gundukan nasi */}
          <motion.g
            style={{ transformOrigin: "44px 41px" }}
            animate={
              play
                ? { rotate: [0, 9, -15, 6, -2, 0], y: [0, 3, -4, 1, 0, 0] }
                : undefined
            }
            transition={{ duration: 0.82, times: [0, 0.16, 0.42, 0.68, 0.86, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            {/* Gagang wajan */}
            <path d="M44 40L58 34" stroke="#0B0F17" strokeWidth="6.5" strokeLinecap="round" />
            <path d="M44 40L58 34" stroke="#FFD60A" strokeWidth="2.8" strokeLinecap="round" />
            {/* Gundukan nasi */}
            <path d="M11 38C13 27 20 22 27 22C34 22 41 27 43 38Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3.5" strokeLinejoin="round" />
            {/* Badan wajan */}
            <path d="M8 38H46C46 47.5 38.5 53 27 53C15.5 53 8 47.5 8 38Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="3.8" strokeLinejoin="round" />
            <path d="M16 45H36" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          </motion.g>
          {/* Telur ceplok di atas: melompat, berbalik sekali, mendarat gepeng lalu membal */}
          <motion.g
            style={{ transformOrigin: "27px 26px" }}
            animate={
              play
                ? {
                    y: [0, 3, -20, -18, 2, -1, 0],
                    rotate: [0, 0, 180, 360, 360, 360, 360],
                    scaleX: [1, 1.15, 0.96, 1, 1.22, 0.92, 1],
                    scaleY: [1, 0.82, 1.05, 1, 0.76, 1.08, 1],
                  }
                : undefined
            }
            transition={{ duration: 0.86, times: [0, 0.14, 0.42, 0.62, 0.78, 0.9, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <ellipse cx="27" cy="26" rx="9" ry="4.8" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="2.8" />
            <circle cx="27" cy="26" r="3" fill="#FFD60A" />
          </motion.g>
        </svg>
      );

    case "kentang":
      // 3 batang loncat bergantian, berputar, masuk lagi, wadah membal
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.rect
            x="20" y="10" width="7" height="26" rx="3" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3"
            style={{ transformOrigin: "23.5px 23px" }}
            animate={play ? { y: [0, 2, -15, 2, 0], rotate: [-10, -10, -34, -6, -10] } : { rotate: -10 }}
            transition={{ duration: 0.72, delay: 0, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.rect
            x="29" y="8" width="7" height="28" rx="3" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3"
            style={{ transformOrigin: "32.5px 22px" }}
            animate={play ? { y: [0, 2, -18, 2, 0], rotate: [0, 0, 16, -5, 0] } : undefined}
            transition={{ duration: 0.72, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.rect
            x="38" y="11" width="7" height="25" rx="3" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3"
            style={{ transformOrigin: "41.5px 23px" }}
            animate={play ? { y: [0, 2, -14, 2, 0], rotate: [9, 9, 34, 6, 9] } : { rotate: 9 }}
            transition={{ duration: 0.72, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.g
            style={{ transformOrigin: "32px 54px" }}
            animate={play ? { scaleX: [1, 1.1, 0.94, 1.08, 0.96, 1], scaleY: [1, 0.9, 1.06, 0.92, 1.04, 1] } : undefined}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M16 26H48L44 52C43.5 54.5 41.5 56 39 56H25C22.5 56 20.5 54.5 20 52L16 26Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="32" cy="41" r="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3" />
          </motion.g>
        </svg>
      );

    case "roti":
      // Roti turun ke pemanggang, "ting", meloncat keluar dengan asap kecil
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          {/* Asap kecil saat meloncat keluar */}
          <motion.path
            d="M22 14C20 11 23 9 21 6M42 14C44 11 41 9 43 6"
            stroke="#CFE8FF"
            strokeWidth="2.8"
            strokeLinecap="round"
            animate={play ? { y: [4, 4, -6, -12], opacity: [0, 0, 1, 0] } : { opacity: 0 }}
            transition={{ duration: 0.85, times: [0, 0.4, 0.65, 1] }}
          />
          {/* Roti */}
          <motion.g
            style={{ transformOrigin: "32px 34px" }}
            animate={
              play
                ? {
                    y: [0, 10, 10, -14, -2, -5, 0],
                    scaleY: [1, 0.86, 0.86, 1.12, 0.94, 1.03, 1],
                  }
                : undefined
            }
            transition={{ duration: 0.86, times: [0, 0.22, 0.36, 0.56, 0.74, 0.88, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M18 22C18 16 23 12 29 12H35C41 12 46 16 46 22V38H18V22Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3.8" strokeLinejoin="round" />
            <path d="M25 22C29 25 35 25 39 22" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
          </motion.g>
          {/* Pemanggang */}
          <motion.g
            style={{ transformOrigin: "32px 52px" }}
            animate={play ? { scaleX: [1, 1.08, 1.08, 0.94, 1.05, 1], scaleY: [1, 0.92, 0.92, 1.06, 0.96, 1] } : undefined}
            transition={{ duration: 0.86, times: [0, 0.22, 0.36, 0.56, 0.78, 1] }}
          >
            <rect x="12" y="34" width="40" height="20" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="3.8" />
            <path d="M22 44H36" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <circle cx="44" cy="44" r="2.8" fill="#FFD60A" stroke="#0B0F17" strokeWidth="2" />
          </motion.g>
        </svg>
      );

    case "es-teh":
      // 2 es batu nyemplung, air menyiprat, sedotan goyang
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          {/* Cipratan air */}
          <motion.circle
            cx="20" cy="18" r="2.5" fill="#CFE8FF"
            animate={play ? { y: [0, -11, -3], x: [0, -6, -9], opacity: [0, 1, 0] } : { opacity: 0 }}
            transition={{ duration: 0.65, delay: 0.24 }}
          />
          <motion.circle
            cx="44" cy="18" r="2.2" fill="#CFE8FF"
            animate={play ? { y: [0, -12, -2], x: [0, 6, 9], opacity: [0, 1, 0] } : { opacity: 0 }}
            transition={{ duration: 0.65, delay: 0.3 }}
          />
          {/* Sedotan goyang */}
          <motion.path
            d="M35 16L42 7L49 6"
            stroke="#FFD60A"
            strokeWidth="4"
            strokeLinecap="round"
            style={{ transformOrigin: "35px 16px" }}
            animate={play ? { rotate: [0, -18, 14, -8, 4, 0] } : undefined}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          />
          <path d="M18 18H46L42 52C41.6 54.5 39.5 56 37 56H27C24.5 56 22.4 54.5 22 52L18 18Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
          {/* 2 es batu nyemplung */}
          <motion.rect
            x="24" y="28" width="8" height="8" rx="2" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="2.5"
            style={{ transformOrigin: "28px 32px" }}
            animate={play ? { y: [0, -16, 4, -2, 0], rotate: [-12, 10, -20, -8, -12] } : { rotate: -12 }}
            transition={{ duration: 0.78, times: [0, 0.28, 0.58, 0.8, 1] }}
          />
          <motion.rect
            x="33" y="37" width="8" height="8" rx="2" fill="#CFE8FF" stroke="#0B0F17" strokeWidth="2.5"
            style={{ transformOrigin: "37px 41px" }}
            animate={play ? { y: [0, -14, 3, -1, 0], rotate: [14, -10, 22, 10, 14] } : { rotate: 14 }}
            transition={{ duration: 0.78, delay: 0.1, times: [0, 0.28, 0.58, 0.8, 1] }}
          />
          <path d="M15 18C15 14.5 17.5 13 20 13H44C46.5 13 49 14.5 49 18H15Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="3.5" />
        </svg>
      );

    case "kopi":
      // Cangkir miring dan kembali, isi beriak, 2 uap meliuk ke atas
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.path
            d="M23 16C20 19 26 20 23 23"
            stroke="#38BDF8" strokeWidth="3" strokeLinecap="round"
            animate={play ? { y: [2, -8, -14], x: [0, -2, 2], opacity: [0.4, 1, 0, 0.9] } : undefined}
            transition={{ duration: 0.85 }}
          />
          <motion.path
            d="M34 14C31 17 37 18 34 21"
            stroke="#CFE8FF" strokeWidth="3" strokeLinecap="round"
            animate={play ? { y: [2, -9, -15], x: [0, 2, -2], opacity: [0.4, 1, 0, 0.9] } : undefined}
            transition={{ duration: 0.85, delay: 0.08 }}
          />
          <motion.g
            style={{ transformOrigin: "29px 52px" }}
            animate={
              play
                ? { rotate: [0, -14, 10, -4, 0], scaleX: [1, 1.06, 0.95, 1.03, 1], scaleY: [1, 0.94, 1.04, 0.98, 1] }
                : undefined
            }
            transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M15 26H43V40C43 47.7 36.7 54 29 54C21.3 54 15 47.7 15 40V26Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
            <motion.path
              d="M19 31C23 29 27 33 31 31C35 29 37 32 39 31"
              stroke="#0B0F17" strokeWidth="2.5" strokeLinecap="round"
              animate={play ? { x: [0, -2, 2, -1, 0], scaleY: [1, 1.25, 0.85, 1.1, 1] } : undefined}
              transition={{ duration: 0.82 }}
            />
            <path d="M43 29H47C50.5 29 53 31.5 53 35C53 38.5 50.5 41 47 41H43" stroke="#0B0F17" strokeWidth="4" strokeLinecap="round" />
          </motion.g>
        </svg>
      );

    case "paket":
      // Kotak bergetar, tutup terbuka, makanan menyembul, tutup menutup
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.g
            style={{ transformOrigin: "32px 52px" }}
            animate={play ? { x: [0, -2.5, 2.5, -2, 0, 0, 0] } : undefined}
            transition={{ duration: 0.85, times: [0, 0.08, 0.16, 0.24, 0.34, 0.7, 1] }}
          >
            {/* Makanan menyembul */}
            <motion.g
              style={{ transformOrigin: "32px 30px" }}
              animate={
                play
                  ? { y: [2, 2, -14, -14, 2], scale: [0.8, 0.8, 1.12, 1.05, 0.8] }
                  : undefined
              }
              transition={{ duration: 0.85, times: [0, 0.28, 0.5, 0.68, 1], ease: [0.22, 1, 0.36, 1] }}
            >
              <circle cx="27" cy="27" r="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="2.8" />
              <rect x="33" y="21" width="6" height="10" rx="2.5" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="2.6" />
            </motion.g>
            {/* Badan kotak */}
            <rect x="12" y="31" width="40" height="21" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" />
            <path d="M32 31V52" stroke="#FFD60A" strokeWidth="5" />
            {/* Tutup */}
            <motion.g
              style={{ transformOrigin: "12px 31px" }}
              animate={
                play
                  ? { rotate: [0, 0, -32, -28, 4, 0], y: [0, 0, -4, -3, 1, 0] }
                  : undefined
              }
              transition={{ duration: 0.85, times: [0, 0.24, 0.46, 0.66, 0.86, 1], ease: [0.22, 1, 0.36, 1] }}
            >
              <rect x="12" y="22" width="40" height="9" rx="3" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" />
              <path d="M32 22V31" stroke="#FFD60A" strokeWidth="5" />
              <path d="M32 22C26 22 21 18 22 14C23 10 29 12 32 22ZM32 22C38 22 43 18 42 14C41 10 35 12 32 22Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3" strokeLinejoin="round" />
            </motion.g>
          </motion.g>
        </svg>
      );

    case "ayam":
      // Paha ayam krispi meloncat & bergoyang dengan percik pedas
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.path
            d="M46 14C48 18 52 19 49 24"
            stroke="#FFD60A" strokeWidth="3.2" strokeLinecap="round"
            animate={play ? { scale: [0, 1.25, 0], y: [0, -6, -10], opacity: [0, 1, 0] } : { opacity: 0.6 }}
            transition={{ duration: 0.78 }}
          />
          <motion.g
            style={{ transformOrigin: "32px 38px" }}
            animate={
              play
                ? {
                    y: [0, 4, -12, 2, -2, 0],
                    rotate: [0, -8, 12, -6, 3, 0],
                    scaleX: [1, 1.12, 0.9, 1.08, 0.97, 1],
                    scaleY: [1, 0.88, 1.12, 0.92, 1.03, 1],
                  }
                : undefined
            }
            transition={{ duration: 0.82, ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M18 44L12 50" stroke="#FFFFFF" strokeWidth="7" strokeLinecap="round" />
            <circle cx="10" cy="48" r="3.5" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="2.4" />
            <circle cx="15" cy="53" r="3.5" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="2.4" />
            <path d="M18 32C18 21 26 14 36 16C45 18 50 26 47 35C44 43 34 49 24 46C18 44 18 38 18 32Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" strokeLinejoin="round" />
            <circle cx="36" cy="28" r="3" fill="#38BDF8" />
          </motion.g>
        </svg>
      );

    case "dimsum":
      // Tutup kukusan terangkat, uap naik, dimsum membal
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.path
            d="M25 18C23 14 27 12 25 8M39 18C37 14 41 12 39 8"
            stroke="#CFE8FF" strokeWidth="2.8" strokeLinecap="round"
            animate={play ? { y: [3, -6, -12], opacity: [0, 1, 0] } : { opacity: 0.3 }}
            transition={{ duration: 0.82 }}
          />
          <motion.g
            style={{ transformOrigin: "32px 35px" }}
            animate={play ? { y: [0, 0, -7, 1, 0], scale: [1, 1, 1.1, 0.94, 1] } : undefined}
            transition={{ duration: 0.82, times: [0, 0.2, 0.5, 0.78, 1] }}
          >
            <circle cx="25" cy="34" r="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3" />
            <circle cx="39" cy="34" r="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3" />
          </motion.g>
          <rect x="12" y="34" width="40" height="17" rx="5" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4" />
          <motion.g
            style={{ transformOrigin: "32px 30px" }}
            animate={play ? { y: [0, 2, -13, 1, 0], rotate: [0, 0, -8, 4, 0] } : undefined}
            transition={{ duration: 0.82, times: [0, 0.16, 0.48, 0.8, 1], ease: [0.22, 1, 0.36, 1] }}
          >
            <path d="M12 32C12 22 20 17 32 17C44 17 52 22 52 32H12Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3.8" strokeLinejoin="round" />
            <circle cx="32" cy="14" r="3" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="2.4" />
          </motion.g>
        </svg>
      );

    case "camilan":
      // Snack bintang/nugget melompat membal dengan kilau kecil
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.circle
            cx="15" cy="18" r="2.8" fill="#CFE8FF"
            animate={play ? { scale: [0, 1.3, 0], opacity: [0, 1, 0] } : { opacity: 0.5 }}
            transition={{ duration: 0.7 }}
          />
          <motion.circle
            cx="49" cy="20" r="2.5" fill="#38BDF8"
            animate={play ? { scale: [0, 1.3, 0], opacity: [0, 1, 0] } : { opacity: 0.5 }}
            transition={{ duration: 0.7, delay: 0.1 }}
          />
          <motion.g
            style={{ transformOrigin: "32px 36px" }}
            animate={
              play
                ? { y: [0, 4, -12, 2, -2, 0], rotate: [0, -10, 14, -5, 0], scaleX: [1, 1.15, 0.88, 1.08, 1], scaleY: [1, 0.85, 1.14, 0.92, 1] }
                : undefined
            }
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <rect x="14" y="22" width="36" height="28" rx="11" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4" />
            <circle cx="25" cy="34" r="2.5" fill="#0B0F17" />
            <circle cx="38" cy="38" r="2.5" fill="#0B0F17" />
            <circle cx="33" cy="29" r="2" fill="#38BDF8" />
          </motion.g>
        </svg>
      );

    case "minuman":
      // Botol/gelas miring pelan, gelembung naik
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.circle
            cx="32" cy="20" r="2.5" fill="#CFE8FF"
            animate={play ? { y: [4, -10, -16], opacity: [0, 1, 0] } : { opacity: 0 }}
            transition={{ duration: 0.78 }}
          />
          <motion.g
            style={{ transformOrigin: "32px 52px" }}
            animate={play ? { rotate: [0, -12, 10, -4, 0], scaleY: [1, 0.92, 1.06, 0.98, 1] } : undefined}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <rect x="26" y="10" width="12" height="7" rx="2.5" fill="#FFD60A" stroke="#0B0F17" strokeWidth="3.2" />
            <path d="M22 22C22 19 25 17 28 17H36C39 17 42 19 42 22L43 49C43 52 40.5 54 37.5 54H26.5C23.5 54 21 52 21 49L22 22Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="3.8" />
            <rect x="24" y="31" width="16" height="10" rx="2" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="2.4" />
          </motion.g>
        </svg>
      );

    case "semua":
    default:
      // 4 kotak berpencar sedikit, berputar, lalu menempel lagi
      return (
        <svg key={key} width="46" height="46" viewBox="0 0 64 64" fill="none" overflow="visible" aria-hidden="true">
          <motion.rect x="10" y="10" width="19" height="19" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "19.5px 19.5px" }}
            animate={play ? { x: [0, 1, -5, 1, 0], y: [0, 1, -5, 1, 0], rotate: [0, -6, -18, 4, 0] } : undefined}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.rect x="35" y="10" width="19" height="19" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "44.5px 19.5px" }}
            animate={play ? { x: [0, -1, 5, -1, 0], y: [0, 1, -5, 1, 0], rotate: [0, 6, 18, -4, 0] } : undefined}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.rect x="10" y="35" width="19" height="19" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "19.5px 44.5px" }}
            animate={play ? { x: [0, 1, -5, 1, 0], y: [0, -1, 5, -1, 0], rotate: [0, 6, 16, -4, 0] } : undefined}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.rect x="35" y="35" width="19" height="19" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4"
            style={{ transformOrigin: "44.5px 44.5px" }}
            animate={play ? { x: [0, -1, 5, -1, 0], y: [0, -1, 5, -1, 0], rotate: [0, -6, -16, 4, 0] } : undefined}
            transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      );
  }
}

function FoodBundleIllustration() {
  return (
    <svg width="240" height="210" viewBox="0 0 250 220" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="mx-auto">
      <ellipse cx="125" cy="194" rx="84" ry="16" fill="rgba(56, 189, 248, 0.14)" />
      <path d="M148 56L164 26L182 22" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
      <path d="M126 62H186L178 152C177.2 158.8 171.4 164 164.5 164H147.5C140.6 164 134.8 158.8 134 152L126 62Z" fill="#38BDF8" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
      <path d="M120 62C120 55 125 50 132 50H180C187 50 192 55 192 62H120Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="5" />
      <rect x="64" y="48" width="12" height="58" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-12 64 48)" />
      <rect x="80" y="38" width="12" height="62" rx="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="4.5" transform="rotate(-3 80 38)" />
      <path d="M54 90H122L114 162C113.2 168 108 172 102 172H74C68 172 62.8 168 62 162L54 90Z" fill="#1E3A5F" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
      <path d="M112 134H198C198 163 178.7 184 155 184C131.3 184 112 163 112 134Z" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="5.5" strokeLinejoin="round" />
      <path d="M122 130C128 116 140 116 146 128C152 114 166 114 172 128C178 118 186 120 189 130" stroke="#FFD60A" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

function shortMenuTitle(name: string): string {
  const cleaned = name
    .replace(/\s*\([^)]*\)/g, "")
    .replace("Indomie Goreng Telor + Kornet", "Indomie Telor")
    .replace("Kentang Goreng + Saus Keju", "Kentang Keju")
    .replace("Roti Bakar Coklat Keju", "Roti Bakar")
    .replace("Nasi Goreng Kampung Bu Is", "Nasi Goreng")
    .replace("Bakmi Ayam Pangsit Rebus", "Bakmi Ayam")
    .replace("Dimsum Siomay Kukus", "Dimsum Kukus")
    .replace("Es Kopi Susu Gula Aren", "Es Kopi Susu")
    .replace("Iced Matcha Latte", "Matcha Latte")
    .replace("Paket Geprek + Nasi + Es Teh", "Paket Geprek")
    .replace("Rice Bowl Chicken Katsu", "Chicken Katsu")
    .replace("Es Teh Manis Jumbo", "Es Teh Jumbo")
    .replace("Martabak Mini Keju Kacang", "Martabak Mini")
    .replace("Air Mineral Dingin 600ml", "Air Mineral");
  return cleaned.trim();
}

const FOOD_OBJECT_POS: Record<string, string> = {
  "fd-air-mineral": "center 60%",
  "fd-es-teh-jumbo": "center 40%",
  "fd-kopi-kosi": "center 55%",
  "fd-matcha-latte": "center 55%",
  "fd-kentang-crispy": "center 55%",
  "fd-indomie-telor": "center 50%",
  "fd-nasgor-bu-is": "center 50%",
  "fd-bakmi-ayam": "center 50%",
  "fd-dimsum-mix": "center 55%",
  "fd-roti-bakar": "center 55%",
  "fd-martabak-mini": "center 55%",
  "fd-paket-duel": "center 50%",
  "fd-paket-squad": "center 50%",
  "fd-geprek-original": "center 50%",
  "fd-ricebowl-katsu": "center 50%",
};

function BentoMenuCard({
  item,
  qty,
  gridClass,
  onOpenDetail,
  onAdd,
  onDec,
}: {
  item: FoodItem;
  qty: number;
  gridClass: string;
  onOpenDetail: () => void;
  onAdd: () => void;
  onDec: () => void;
}) {
  return (
    <article
      onClick={onOpenDetail}
      className={`group relative cursor-pointer overflow-hidden rounded-[18px] border border-[#232A38] bg-[#121722] p-4 ${gridClass}`}
    >
      {/* Top-Left Short Bold Name + Small Yellow Price */}
      <div className="relative z-10 max-w-[92%]">
        <h3 className="font-display line-clamp-2 text-[17px] leading-[1.15] font-extrabold text-white sm:text-xl">
          {shortMenuTitle(item.name)}
        </h3>
        <p className="font-mono mt-1 text-xs font-extrabold text-[#FFD60A]">
          {formatRupiah(item.price)}
        </p>
      </div>

      {/* Full-bleed Bottom Food Image with smooth top feather into #121722 */}
      {item.imageUrl ? (
        <img
          src={item.imageUrl}
          alt={item.name}
          loading="lazy"
          decoding="async"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[68%] w-full object-cover transition-transform duration-300 group-hover:scale-105"
          style={{
            objectPosition: FOOD_OBJECT_POS[item.id] ?? "center",
            maskImage: "linear-gradient(to bottom, transparent 0%, #000 45%)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, #000 45%)",
          }}
        />
      ) : (
        <div className="pointer-events-none absolute right-2 bottom-2 opacity-20">
          <FoodCategorySvg kind={item.visualCategory} tick={0} reduced={true} />
        </div>
      )}

      {/* Small Circular + / Stepper Button in Bottom-Right Corner */}
      <div
        className="absolute right-3 bottom-3 z-20"
        onClick={(e) => e.stopPropagation()}
      >
        {qty === 0 ? (
          <button
            type="button"
            onClick={onAdd}
            aria-label={`Tambah ${item.name}`}
            className="flex h-8 w-8 items-center justify-center rounded-full text-base font-extrabold text-[#0B0F17] shadow-md transition-transform active:scale-90"
            style={{ backgroundColor: "#CFE8FF" }}
          >
            +
          </button>
        ) : (
          <div className="flex items-center gap-1 rounded-full bg-[#0B0F17]/90 px-1.5 py-0.5 shadow-md">
            <button
              type="button"
              onClick={onDec}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white"
            >
              −
            </button>
            <span className="font-mono min-w-4 text-center text-xs font-extrabold text-white">
              {qty}
            </span>
            <button
              type="button"
              onClick={onAdd}
              className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-[#0B0F17]"
              style={{ backgroundColor: "#FFD60A" }}
            >
              +
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function TalFoodContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const bookingParam = searchParams.get("booking")?.trim().toUpperCase() ?? "";

  const { stations, bookings, currentUser } = useVenue();

  const [selectedShop, setSelectedShop] = useState<FoodShop | null>(null);
  const [detailItem, setDetailItem] = useState<FoodItem | null>(null);
  const [filterKey, setFilterKey] = useState<MenuFilterKey>("semua");
  const [query, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [draftStationId, setDraftStationId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const reducedMotion = Boolean(useReducedMotion());
  const catStripRef = useRef<HTMLDivElement | null>(null);
  const catBtnRefs = useRef<Partial<Record<MenuFilterKey, HTMLButtonElement | null>>>({});
  const underlineInitRef = useRef(false);
  const [catTicks, setCatTicks] = useState<Partial<Record<MenuFilterKey, number>>>({});
  const [slideTick, setSlideTick] = useState(0);
  const [underlineRect, setUnderlineRect] = useState<{ left: number; width: number }>({
    left: 0,
    width: 26,
  });
  const [underlineReady, setUnderlineReady] = useState(false);
  const [idleBreathingKey, setIdleBreathingKey] = useState<MenuFilterKey | null>(null);
  const [stripInView, setStripInView] = useState(true);
  const [stripTouched, setStripTouched] = useState(false);
  const [stripCanScrollLeft, setStripCanScrollLeft] = useState(false);
  const [stripCanScrollRight, setStripCanScrollRight] = useState(false);

  const isCartTab = tabParam === "keranjang";

  const availableCategories = useMemo(() => {
    const scope = selectedShop
      ? FOOD_MENU.filter((m) => m.shopId === selectedShop.id)
      : FOOD_MENU;
    const present = new Set<FoodVisualCategory>(scope.map((m) => m.visualCategory));
    return VISUAL_CATEGORIES.filter(
      (c) => c.key === "semua" || present.has(c.key)
    );
  }, [selectedShop]);

  useEffect(() => {
    const updateScrollArrows = () => {
      const el = catStripRef.current;
      if (!el) return;
      setStripCanScrollLeft(el.scrollLeft > 2);
      setStripCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };

    const measure = () => {
      const btn = catBtnRefs.current[filterKey];
      if (!btn) return;
      const width = Math.max(24, Math.min(40, Math.round(btn.offsetWidth * 0.56)));
      const left = btn.offsetLeft + btn.offsetWidth / 2 - width / 2;
      setUnderlineRect({ left, width });
      if (!underlineInitRef.current) {
        underlineInitRef.current = true;
        setUnderlineReady(true);
      }
      updateScrollArrows();
    };

    const raf = requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    const el = catStripRef.current;
    el?.addEventListener("scroll", updateScrollArrows, { passive: true });
    let cancelled = false;
    if (typeof document !== "undefined" && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) requestAnimationFrame(measure);
      });
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      el?.removeEventListener("scroll", updateScrollArrows);
    };
  }, [filterKey, isCartTab, availableCategories, selectedShop]);

  useEffect(() => {
    const el = catStripRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        setStripInView(entries[0]?.isIntersecting ?? true);
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [isCartTab]);

  useEffect(() => {
    if (reducedMotion || stripTouched || !stripInView || isCartTab) return;
    const isTouch =
      typeof window !== "undefined" &&
      window.matchMedia?.("(hover: none), (pointer: coarse)").matches;
    if (!isTouch) return;
    const inactive = availableCategories
      .map((c) => c.key)
      .filter((k) => k !== filterKey);
    if (inactive.length === 0) return;

    let idx = 0;
    const timer = window.setInterval(() => {
      const nextKey = inactive[idx % inactive.length];
      idx += 1;
      setIdleBreathingKey(nextKey);
      window.setTimeout(() => {
        setIdleBreathingKey((cur) => (cur === nextKey ? null : cur));
      }, 1100);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [availableCategories, filterKey, isCartTab, reducedMotion, stripInView, stripTouched]);

  useEffect(() => {
    document.title = selectedShop
      ? `${selectedShop.name} · Tal.Food`
      : "Tal.Food — Pesan Makanan & Minuman Mabar";
  }, [selectedShop]);
  const selectedStationId =
    draftStationId ?? stations[4]?.id ?? stations[0]?.id ?? "";
  const selectedStationName =
    stations.find((s) => s.id === selectedStationId)?.name ?? "Meja 05";

  const matchesFilter = (item: FoodItem, key: MenuFilterKey): boolean => {
    if (key === "semua") return true;
    return item.visualCategory === key;
  };

  const filteredShops = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FOOD_SHOPS.filter((s) => {
      const hasMatchFilter =
        filterKey === "semua" ||
        FOOD_MENU.some((m) => m.shopId === s.id && matchesFilter(m, filterKey));
      if (!hasMatchFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        FOOD_MENU.some(
          (m) => m.shopId === s.id && m.name.toLowerCase().includes(q)
        )
      );
    });
  }, [query, filterKey]);

  const shopMenu = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = selectedShop
      ? FOOD_MENU.filter((m) => m.shopId === selectedShop.id)
      : FOOD_MENU;
    return base.filter((m) => {
      const okFilter = matchesFilter(m, filterKey);
      const okQ =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return okFilter && okQ;
    });
  }, [selectedShop, filterKey, query]);

  const cartItems = useMemo(
    () =>
      FOOD_MENU.filter((m) => (cart[m.id] ?? 0) > 0).map((m) => ({
        ...m,
        qty: cart[m.id] ?? 0,
      })),
    [cart]
  );

  const totalQty = cartItems.reduce((sum, i) => sum + i.qty, 0);
  const totalIdr = cartItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  const updateQty = (id: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[id] ?? 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  };

  const handleCheckout = async () => {
    if (submitting || cartItems.length === 0) return;
    setSubmitting(true);
    try {
      const linked = bookingParam
        ? bookings.find((b) => b.code.toUpperCase() === bookingParam)
        : undefined;
      await fetch("/api/food-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingCode: bookingParam || linked?.code || null,
          stationId: selectedStationId || null,
          customerName:
            linked?.customer_name ??
            (currentUser?.nickname !== "Pemain Tamu"
              ? currentUser?.nickname
              : "Pemain Meja"),
          customerPhone: linked?.customer_phone ?? currentUser?.phone ?? "",
          items: cartItems.map((i) => ({
            id: i.id,
            name: i.name,
            price_idr: i.price,
            qty: i.qty,
          })),
          note: note.trim() || null,
        }),
      }).catch(() => {});
    } finally {
      setSubmitting(false);
      setConfirmed(true);
    }
  };

  // Chunk menu items into repeating 4-item bento blocks: left 2 equal, right short + tall
  const bentoChunks: FoodItem[][] = [];
  for (let i = 0; i < shopMenu.length; i += 4) {
    bentoChunks.push(shopMenu.slice(i, i + 4));
  }

  if (confirmed) {
    return (
      <div className="mx-auto flex min-h-[75dvh] w-full max-w-[520px] flex-col items-center justify-center px-6 py-12 text-center">
        <FoodBundleIllustration />
        <h1 className="font-display mt-6 text-3xl leading-tight font-extrabold text-white">
          Pesanan kamu lagi{" "}
          <span style={{ color: "#FFD60A" }}>menuju meja!</span>
        </h1>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-300">
          Lanjut aja mabarnya, camilan segera datang ke{" "}
          <span className="font-bold text-white">{selectedStationName}</span>.
        </p>
        <button
          type="button"
          onClick={() => {
            setCart({});
            setNote("");
            setConfirmed(false);
            setSelectedShop(null);
            router.push("/makanan");
          }}
          className="mt-8 w-full max-w-xs rounded-full py-3.5 text-sm font-extrabold text-[#0B0F17] transition-transform active:scale-[0.98]"
          style={{ backgroundColor: "#CFE8FF" }}
        >
          Kembali ke Daftar Warung
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pt-3 pb-32 sm:px-6 lg:px-8">
      {/* Header TANPA background box — teks & search bar langsung di atas rays */}
      <header className="pb-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              {(selectedShop || isCartTab) && (
                <button
                  type="button"
                  onClick={() => {
                    if (isCartTab) {
                      router.push("/makanan");
                    } else {
                      setSelectedShop(null);
                      setFilterKey("semua");
                      setSearch("");
                    }
                  }}
                  aria-label="Kembali"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white transition-colors hover:border-[#38BDF8]"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                  </svg>
                </button>
              )}

              <div>
                <p className="text-[10px] font-extrabold tracking-widest text-slate-400">
                  ANTAR KE
                </p>
                <select
                  value={selectedStationId}
                  onChange={(e) => setDraftStationId(e.target.value)}
                  aria-label="Pilih meja tujuan"
                  className="cursor-pointer bg-transparent text-sm font-extrabold text-[#FFD60A] outline-none sm:text-base"
                >
                  {stations.length === 0 ? (
                    <option value="" className="bg-[#121722] text-white">
                      Meja 05
                    </option>
                  ) : (
                    stations.map((s) => (
                      <option
                        key={s.id}
                        value={s.id}
                        className="bg-[#121722] text-white"
                      >
                        {s.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <h1 className="font-display pt-1 text-3xl font-extrabold text-white sm:text-4xl">
              {isCartTab
                ? "Keranjang Pesanan"
                : selectedShop
                  ? selectedShop.name
                  : "Mau pesan dari mana?"}
            </h1>
            <p className="max-w-xl text-xs leading-relaxed text-slate-300/85 sm:text-sm">
              {isCartTab
                ? `Antar langsung ke ${selectedStationName}. Pembayaran digabung ke kasir saat sesi selesai.`
                : selectedShop
                  ? `${selectedShop.type} · ${selectedShop.distance} · Estimasi ${selectedShop.eta}`
                  : "Pilih kantin studio atau warung sekitar. Pembayaran digabung ke kasir saat sesi selesai."}
            </p>
          </div>

          {!isCartTab && (
            <form
              onSubmit={(e) => e.preventDefault()}
              className="flex w-full items-center gap-2 rounded-full border border-white/15 bg-[#121722]/75 py-1.5 pr-1.5 pl-4 md:w-80 lg:w-96"
            >
              <input
                type="search"
                value={query}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  selectedShop
                    ? `Cari menu di ${selectedShop.name}...`
                    : "Cari warung atau makanan..."
                }
                className="min-w-0 flex-1 bg-transparent text-xs font-medium text-white outline-none placeholder:text-slate-400 sm:text-sm"
              />
              <button
                type="submit"
                aria-label="Cari"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0B0F17]"
                style={{ backgroundColor: "#FFD60A" }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>
            </form>
          )}
        </div>
      </header>

      {/* Kategori Ilustrasi SVG Kartun (panah di luar area ikon + scroll-snap + ruang animasi utuh) */}
      {!isCartTab && (
        <div className="-mt-8 mb-5 flex items-center gap-2">
          {/* Tombol panah kiri (HP & PC), di luar area ikon, hanya muncul jika bisa geser kiri */}
          {stripCanScrollLeft && (
            <button
              type="button"
              aria-label="Geser kategori ke kiri"
              onClick={() =>
                catStripRef.current?.scrollBy({ left: -240, behavior: "smooth" })
              }
              className="mt-5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#232A38] bg-[#121722] text-white shadow-md transition-colors hover:border-[#38BDF8] hover:text-[#FFD60A] active:scale-90"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          )}

          {/* Container scroll dengan padding-top 32px & padding-bottom 12px + scroll-snap */}
          <div
            ref={catStripRef}
            onTouchStart={() => setStripTouched(true)}
            onPointerDown={() => setStripTouched(true)}
            className="no-scrollbar relative min-w-0 flex-1 snap-x snap-mandatory overflow-x-auto scroll-px-3 px-3 pt-8 pb-3"
            style={{
              maskImage:
                stripCanScrollLeft && stripCanScrollRight
                  ? "linear-gradient(to right, transparent 0%, #000 18px, #000 calc(100% - 18px), transparent 100%)"
                  : stripCanScrollLeft
                    ? "linear-gradient(to right, transparent 0%, #000 18px, #000 100%)"
                    : stripCanScrollRight
                      ? "linear-gradient(to right, #000 0%, #000 calc(100% - 18px), transparent 100%)"
                      : undefined,
              WebkitMaskImage:
                stripCanScrollLeft && stripCanScrollRight
                  ? "linear-gradient(to right, transparent 0%, #000 18px, #000 calc(100% - 18px), transparent 100%)"
                  : stripCanScrollLeft
                    ? "linear-gradient(to right, transparent 0%, #000 18px, #000 100%)"
                    : stripCanScrollRight
                      ? "linear-gradient(to right, #000 0%, #000 calc(100% - 18px), transparent 100%)"
                      : undefined,
            }}
          >
            <div className="relative flex w-max gap-3 sm:gap-4">
              {availableCategories.map((c) => {
                const active = filterKey === c.key;
                const tick = catTicks[c.key] ?? 0;
                const breathing = idleBreathingKey === c.key && !active && !reducedMotion;
                return (
                  <button
                    key={c.key}
                    ref={(el) => {
                      catBtnRefs.current[c.key] = el;
                    }}
                    type="button"
                    onClick={(e) => {
                      if (c.key !== filterKey) {
                        setSlideTick((s) => s + 1);
                      }
                      setFilterKey(c.key);
                      setCatTicks((prev) => ({
                        ...prev,
                        [c.key]: (prev[c.key] ?? 0) + 1,
                      }));
                      e.currentTarget.scrollIntoView({
                        behavior: "smooth",
                        inline: "center",
                        block: "nearest",
                      });
                    }}
                    className="group flex shrink-0 snap-start cursor-pointer flex-col items-center gap-1.5 px-2.5 pb-1.5 outline-none"
                  >
                    <motion.div
                      whileHover={
                        reducedMotion
                          ? undefined
                          : {
                              scale: 1.08,
                              scaleX: 1.1,
                              scaleY: 1.05,
                              transition: { type: "spring", stiffness: 280, damping: 18 },
                            }
                      }
                      whileTap={reducedMotion ? undefined : { scale: 0.92 }}
                      animate={
                        tick > 0 && !reducedMotion
                          ? {
                              scaleX: [1, 1.2, 0.85, 1.06, 1],
                              scaleY: [1, 0.8, 1.15, 0.94, 1],
                              y: [0, 3, -9, -1, 0],
                            }
                          : breathing
                            ? {
                                scaleX: [1, 1.07, 1],
                                scaleY: [1, 1.04, 1],
                              }
                            : undefined
                      }
                      transition={
                        breathing
                          ? { duration: 1.05, ease: "easeInOut" }
                          : {
                              duration: 0.72,
                              times: [0, 0.16, 0.46, 0.74, 1],
                              ease: [0.22, 1, 0.36, 1],
                            }
                      }
                      className="transition-transform duration-300 ease-out group-hover:-rotate-3"
                    >
                      <FoodCategorySvg
                        kind={c.key}
                        tick={tick}
                        reduced={reducedMotion}
                      />
                    </motion.div>
                    <span
                      className="text-xs font-extrabold whitespace-nowrap"
                      style={{ color: active ? "#FFD60A" : "#CBD5E1" }}
                    >
                      {c.label}
                    </span>
                  </button>
                );
              })}

              {/* Satu garis kuning persisten di DALAM container scroll, selalu tepat di tengah bawah label aktif */}
              <motion.span
                aria-hidden="true"
                initial={false}
                animate={{
                  x: underlineRect.left,
                  width: underlineRect.width,
                  opacity: underlineReady ? 1 : 0,
                }}
                transition={
                  underlineReady && slideTick > 0
                    ? {
                        x: { type: "spring", stiffness: 360, damping: 24, mass: 0.8 },
                        width: { type: "spring", stiffness: 360, damping: 24, mass: 0.8 },
                      }
                    : { duration: 0 }
                }
                className="pointer-events-none absolute bottom-0 left-0 h-[3px]"
              >
                <motion.span
                  key={slideTick}
                  className="block h-full w-full rounded-full"
                  style={{ backgroundColor: "#FFD60A", transformOrigin: "center" }}
                  animate={
                    slideTick > 0 && !reducedMotion
                      ? { scaleX: [1, 1.65, 0.84, 1.08, 1] }
                      : { scaleX: 1 }
                  }
                  transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                />
              </motion.span>
            </div>
          </div>

          {/* Tombol panah kanan (HP & PC), di luar area ikon, hanya muncul jika bisa geser kanan */}
          {stripCanScrollRight && (
            <button
              type="button"
              aria-label="Geser kategori ke kanan"
              onClick={() =>
                catStripRef.current?.scrollBy({ left: 240, behavior: "smooth" })
              }
              className="mt-5 flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#232A38] bg-[#121722] text-white shadow-md transition-colors hover:border-[#38BDF8] hover:text-[#FFD60A] active:scale-90"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          )}
        </div>
      )}

      <AnimatePresence mode="wait">
        {isCartTab ? (
          <motion.section
            key="cart-view"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            {cartItems.length === 0 ? (
              <div className="py-16 text-center">
                <p className="text-sm text-slate-300">
                  Keranjang masih kosong. Pilih warung dulu untuk menambah menu.
                </p>
                <button
                  type="button"
                  onClick={() => router.push("/makanan")}
                  className="mt-4 rounded-full px-6 py-2.5 text-sm font-extrabold text-[#0B0F17]"
                  style={{ backgroundColor: "#CFE8FF" }}
                >
                  Pilih Warung
                </button>
              </div>
            ) : (
              <>
                <div className="divide-y divide-white/10 border-y border-white/10">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <div className="flex items-center gap-3.5">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            loading="lazy"
                            className="h-16 w-16 rounded-2xl object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#232A38] bg-[#121722] opacity-70">
                            <FoodCategorySvg kind={item.visualCategory} tick={0} reduced={true} />
                          </div>
                        )}
                        <div>
                          <h3 className="text-sm font-extrabold text-white">
                            {item.name}
                          </h3>
                          <p className="font-mono mt-0.5 text-xs font-bold text-[#38BDF8]">
                            {formatRupiah(item.price)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-sm font-bold text-white"
                        >
                          −
                        </button>
                        <span className="font-mono min-w-5 text-center text-sm font-extrabold text-white">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold text-[#0B0F17]"
                          style={{ backgroundColor: "#FFD60A" }}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="max-w-md space-y-4">
                  <div>
                    <label className="text-xs font-bold text-slate-300">
                      Catatan Pesanan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Contoh: pedas sedang, es sedikit"
                      className="mt-1.5 w-full rounded-full border border-white/15 bg-[#121722]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-[#38BDF8]"
                    />
                  </div>
                  <div className="flex items-baseline justify-between pt-2">
                    <span className="text-sm text-slate-300">Total</span>
                    <span className="font-mono text-2xl font-extrabold text-white">
                      {formatRupiah(totalIdr)}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleCheckout}
                    className="w-full rounded-full py-3.5 text-sm font-extrabold text-[#0B0F17] disabled:opacity-60"
                    style={{ backgroundColor: "#CFE8FF" }}
                  >
                    {submitting ? "Mengirim..." : "Pesan Sekarang"}
                  </button>
                </div>
              </>
            )}
          </motion.section>
        ) : !selectedShop ? (
          /* HALAMAN AWAL: 7 WARUNG dengan CSS maskImage feather (zero seam!) */
          <motion.section
            key="shop-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
                Warung &amp; Kantin Tersedia
              </h2>
              <span className="text-xs font-semibold text-slate-300">
                {filteredShops.length} tempat
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredShops.map((shop) => {
                const isOfficial = Boolean(shop.isOfficial);
                return (
                  <button
                    key={shop.id}
                    type="button"
                    onClick={() => {
                      setSelectedShop(shop);
                      setFilterKey("semua");
                      setSearch("");
                    }}
                    className={`group relative flex w-full items-stretch overflow-hidden rounded-[20px] bg-[#121722] text-left transition-transform duration-200 hover:-translate-y-0.5 ${
                      isOfficial
                        ? "official-sheen min-h-[176px] md:col-span-2"
                        : "min-h-[144px] border border-[#232A38] hover:border-[#38BDF8]/50"
                    }`}
                  >
                    {/* Kiri: Teks di atas warna/motif kartu */}
                    <div
                      className={`relative z-10 flex flex-col justify-between p-5 sm:p-6 ${
                        isOfficial ? "w-[62%] sm:w-[54%]" : "w-[62%] sm:w-[58%]"
                      }`}
                    >
                      <div>
                        {isOfficial && (
                          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#FFD60A] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B0F17]">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            Official
                          </span>
                        )}
                        <h3
                          className={`font-display font-extrabold text-white ${
                            isOfficial ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                          }`}
                        >
                          {shop.name}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#8B93A3] sm:text-sm">
                          {shop.type}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold">
                        <span className="text-[#38BDF8]">{shop.distance}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-slate-300">{shop.eta}</span>
                      </div>
                    </div>

                    {/* Kanan: Foto WARUNG memudar langsung via maskImage (TANPA garis batas/sliver) */}
                    <div
                      className="pointer-events-none absolute top-0 right-0 bottom-0 w-[56%]"
                      style={{
                        maskImage:
                          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.25) 28%, black 62%, black 100%)",
                        WebkitMaskImage:
                          "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.25) 28%, black 62%, black 100%)",
                      }}
                    >
                      <img
                        src={shop.image480}
                        srcSet={`${shop.image480} 480w, ${shop.image800} 800w`}
                        sizes="(max-width: 768px) 56vw, 480px"
                        alt={shop.name}
                        loading={isOfficial ? "eager" : "lazy"}
                        decoding="async"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.section>
        ) : (
          /* HALAMAN MENU: Grid Bento 2 Kolom Berulang (kiri lebih lebar 2 sama tinggi, kanan 1 pendek + 1 tinggi) */
          <motion.section
            key="menu-list"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="space-y-4"
          >
            {shopMenu.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-300">
                Menu tidak ditemukan untuk kategori ini.
              </p>
            ) : (
              bentoChunks.map((chunk, chunkIdx) => (
                <div
                  key={chunkIdx}
                  className="grid h-[440px] gap-3 sm:h-[510px]"
                  style={{
                    gridTemplateColumns: "minmax(0, 57fr) minmax(0, 43fr)",
                    gridTemplateRows: "repeat(6, minmax(0, 1fr))",
                  }}
                >
                  {chunk[0] && (
                    <BentoMenuCard
                      item={chunk[0]}
                      qty={cart[chunk[0].id] ?? 0}
                      gridClass="col-start-1 row-start-1 row-span-3"
                      onOpenDetail={() => setDetailItem(chunk[0])}
                      onAdd={() => updateQty(chunk[0].id, 1)}
                      onDec={() => updateQty(chunk[0].id, -1)}
                    />
                  )}
                  {chunk[1] && (
                    <BentoMenuCard
                      item={chunk[1]}
                      qty={cart[chunk[1].id] ?? 0}
                      gridClass="col-start-1 row-start-4 row-span-3"
                      onOpenDetail={() => setDetailItem(chunk[1])}
                      onAdd={() => updateQty(chunk[1].id, 1)}
                      onDec={() => updateQty(chunk[1].id, -1)}
                    />
                  )}
                  {chunk[2] && (
                    <BentoMenuCard
                      item={chunk[2]}
                      qty={cart[chunk[2].id] ?? 0}
                      gridClass="col-start-2 row-start-1 row-span-2"
                      onOpenDetail={() => setDetailItem(chunk[2])}
                      onAdd={() => updateQty(chunk[2].id, 1)}
                      onDec={() => updateQty(chunk[2].id, -1)}
                    />
                  )}
                  {chunk[3] && (
                    <BentoMenuCard
                      item={chunk[3]}
                      qty={cart[chunk[3].id] ?? 0}
                      gridClass="col-start-2 row-start-3 row-span-4"
                      onOpenDetail={() => setDetailItem(chunk[3])}
                      onAdd={() => updateQty(chunk[3].id, 1)}
                      onDec={() => updateQty(chunk[3].id, -1)}
                    />
                  )}
                </div>
              ))
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {/* Detail Menu Popup */}
      <AnimatePresence>
        {detailItem && (
          <motion.div
            key="detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDetailItem(null)}
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          >
            <motion.div
              key="detail-card"
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm overflow-hidden rounded-[22px] border border-[#232A38] bg-[#121722] text-white shadow-2xl"
            >
              <div className="relative h-52 w-full bg-[#0B0F17]">
                {detailItem.imageUrl ? (
                  <img
                    src={detailItem.imageUrl}
                    alt={detailItem.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center opacity-50">
                    <FoodCategorySvg kind={detailItem.visualCategory} tick={0} reduced={true} />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  aria-label="Tutup detail menu"
                  className="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white"
                >
                  ✕
                </button>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#38BDF8]">
                    {detailItem.category}
                  </span>
                  {detailItem.badge && (
                    <span className="text-[11px] font-bold text-[#FFD60A]">
                      · {detailItem.badge}
                    </span>
                  )}
                </div>
                <h3 className="font-display text-xl font-extrabold text-white">
                  {detailItem.name}
                </h3>
                <p className="text-xs leading-relaxed text-slate-300">
                  {detailItem.description}
                </p>
                <div className="flex items-center justify-between pt-2">
                  <span className="font-mono text-lg font-extrabold text-[#FFD60A]">
                    {formatRupiah(detailItem.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      updateQty(detailItem.id, 1);
                      setDetailItem(null);
                    }}
                    className="rounded-full px-5 py-2 text-xs font-extrabold text-[#0B0F17]"
                    style={{ backgroundColor: "#CFE8FF" }}
                  >
                    + Tambah ke Keranjang
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bar Keranjang Melayang */}
      <AnimatePresence>
        {!isCartTab && totalQty > 0 && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed right-4 left-4 z-50 mx-auto max-w-[460px]"
            style={{ bottom: "94px" }}
          >
            <div className="flex items-center justify-between gap-3 rounded-full border border-[#232A38] bg-[#121722] py-2 pr-2 pl-5 shadow-2xl">
              <div>
                <p className="text-[11px] font-bold text-[#8B93A3]">
                  {totalQty} item dipilih
                </p>
                <p className="font-mono text-sm font-extrabold text-white">
                  {formatRupiah(totalIdr)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => router.push("/makanan?tab=keranjang")}
                className="rounded-full px-5 py-2.5 text-xs font-extrabold text-[#0B0F17]"
                style={{ backgroundColor: "#CFE8FF" }}
              >
                Lihat Keranjang
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function MakananPage() {
  return (
    <Suspense fallback={null}>
      <TalFoodContent />
    </Suspense>
  );
}
