"use client";

import { useId } from "react";
import { motion, useReducedMotion } from "motion/react";

export type FoodOrderStatus = "diterima" | "disiapkan" | "diantar" | "sampai";

export const STATUS_STEPS: { key: FoodOrderStatus; label: string; desc: string }[] = [
  { key: "diterima", label: "Diterima", desc: "Pesanan sudah masuk ke kasir & dapur." },
  { key: "disiapkan", label: "Disiapkan", desc: "Koki Tal.Food sedang memasak pesanan kamu." },
  { key: "diantar", label: "Diantar", desc: "Koki mengantar pesanan menuju meja PS." },
  { key: "sampai", label: "Sampai", desc: "Pesanan tiba! Selamat mabar." },
];

/**
 * Adegan "Disiapkan" — Rig SVG per bagian dengan maskot Tal.Food (gaya chubby, jelly 4s loop):
 * - Kepala & badan bulat kuning (#FFE55C -> #FFC815 -> #F59E0B), pipi merona (#FF5A3C), mata berkedip (#1D1A2F)
 * - Lidah kecil menjulur saat fokus mengaduk & melempar wajan
 * - Topi koki putih membal menyusul sedikit terlambat
 * - Lengan kiri memegang gagang wajan, lengan kanan mengaduk dengan spatula
 * - Nasi & telur ceplok meloncat lalu tertangkap kembali di wajan, lalu dituang ke piring di meja
 * - Tanpa outline/kotak di luar adegan; tepi contact shadow & glow memudar halus ke background
 */
export function DisiapkanMascotScene({
  hero = false,
  className = "",
}: {
  hero?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const loop4 = { duration: 4, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <div
      className={`relative mx-auto flex items-center justify-center overflow-hidden ${
        hero ? "h-[320px] w-full max-w-[560px]" : "h-[76px] w-[104px]"
      } ${className}`}
      style={
        hero
          ? {
              maskImage:
                "radial-gradient(ellipse 88% 84% at 50% 54%, #000 62%, transparent 100%)",
              WebkitMaskImage:
                "radial-gradient(ellipse 88% 84% at 50% 54%, #000 62%, transparent 100%)",
            }
          : undefined
      }
    >
      <svg
        viewBox="0 0 360 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full"
        aria-label="Animasi koki Tal.Food menyiapkan pesanan"
      >
        <defs>
          <radialGradient id={`body-${uid}`} cx="42%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFE55C" />
            <stop offset="62%" stopColor="#FFC815" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
          <linearGradient id={`hat-${uid}`} x1="120" y1="22" x2="120" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="76%" stopColor="#F1F5F9" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id={`apron-${uid}`} x1="120" y1="138" x2="120" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF7A2F" />
            <stop offset="100%" stopColor="#D9380A" />
          </linearGradient>
          <linearGradient id={`counter-${uid}`} x1="180" y1="176" x2="180" y2="240" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id={`wok-${uid}`} x1="190" y1="138" x2="190" y2="176" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft ambient halo behind stove/chef */}
        <ellipse cx="180" cy="146" rx="146" ry="86" fill={`url(#glow-${uid})`} />

        {/* Contact shadow under mascot (widens when mascot squashes!) */}
        <motion.ellipse
          cx="118"
          cy="226"
          rx="48"
          ry="10"
          fill="#020617"
          opacity="0.58"
          style={{ transformOrigin: "118px 226px" }}
          animate={
            reduce
              ? undefined
              : { scaleX: [1, 1.12, 0.94, 1.1, 0.96, 1.03, 1], opacity: [0.55, 0.68, 0.45, 0.65, 0.5, 0.58, 0.55] }
          }
          transition={{ ...loop4, times: [0, 0.14, 0.34, 0.52, 0.68, 0.84, 1] }}
        />

        {/* === TAL.FOOD CHEF MASCOT (RIG PER BAGIAN) === */}
        <g id="chef-root">
          {/* Short chubby feet grounded on floor */}
          <ellipse cx="96" cy="222" rx="15" ry="9" fill="#E07A00" />
          <ellipse cx="140" cy="222" rx="15" ry="9" fill="#E07A00" />

          {/* Volume-preserving jelly body+head group anchored at bottom */}
          <motion.g
            style={{ transformOrigin: "118px 222px" }}
            animate={
              reduce
                ? undefined
                : {
                    scaleX: [1, 1.09, 0.93, 1.08, 0.96, 1.03, 1],
                    scaleY: [1, 0.92, 1.08, 0.93, 1.04, 0.97, 1],
                    y: [0, 2, -6, 1, -2, 0, 0],
                  }
            }
            transition={{ ...loop4, times: [0, 0.14, 0.34, 0.52, 0.68, 0.84, 1] }}
          >
            {/* Round chubby body */}
            <ellipse cx="118" cy="176" rx="46" ry="44" fill={`url(#body-${uid})`} />

            {/* Orange chef apron + strap */}
            <path d="M90 156C90 150 96 146 102 146H134C140 146 146 150 146 156V204C146 212 134 218 118 218C102 218 90 212 90 204V156Z" fill={`url(#apron-${uid})`} />
            <path d="M100 148V134M136 148V134" stroke="#FF7A2F" strokeWidth="6" strokeLinecap="round" />

            {/* Chubby head */}
            <motion.g
              style={{ transformOrigin: "118px 136px" }}
              animate={
                reduce
                  ? undefined
                  : { rotate: [0, -4, 5, -3, 2, 0], y: [0, 1.5, -2.5, 1, -0.5, 0] }
              }
              transition={{ ...loop4, times: [0, 0.18, 0.4, 0.6, 0.8, 1] }}
            >
              <ellipse cx="118" cy="108" rx="46" ry="40" fill={`url(#body-${uid})`} />

              {/* Rosy cheeks */}
              <ellipse cx="89" cy="117" rx="8.5" ry="4.8" fill="#FF5A3C" opacity="0.52" />
              <ellipse cx="147" cy="117" rx="8.5" ry="4.8" fill="#FF5A3C" opacity="0.52" />

              {/* Eyes (blinking cleanly) */}
              <motion.g
                style={{ transformOrigin: "118px 107px" }}
                animate={
                  reduce
                    ? undefined
                    : { scaleY: [1, 1, 0.1, 1, 1, 1, 0.1, 1] }
                }
                transition={{ duration: 4, repeat: Infinity, times: [0, 0.22, 0.25, 0.28, 0.68, 0.72, 0.75, 0.78] }}
              >
                <ellipse cx="101" cy="107" rx="5.5" ry="6.5" fill="#1D1A2F" />
                <circle cx="99.3" cy="104.5" r="2" fill="#FFFFFF" />
                <ellipse cx="135" cy="107" rx="5.5" ry="6.5" fill="#1D1A2F" />
                <circle cx="133.3" cy="104.5" r="2" fill="#FFFFFF" />
              </motion.g>

              {/* Happy focused mouth + tiny tongue slightly sticking out */}
              <path
                d="M108 122C112 127 124 127 128 122"
                stroke="#1D1A2F"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
              <motion.path
                d="M119 124.5C119 129.5 123.5 131.5 126.5 128.5C128.2 126.8 126.5 123.5 123.5 123.5"
                fill="#FF6B6B"
                stroke="#1D1A2F"
                strokeWidth="1.6"
                style={{ transformOrigin: "123px 124px" }}
                animate={reduce ? undefined : { scaleY: [0.3, 1.1, 1.2, 0.8, 0.3], opacity: [0, 1, 1, 1, 0] }}
                transition={{ ...loop4, times: [0, 0.18, 0.45, 0.72, 0.9] }}
              />

              {/* Chef hat (delayed secondary bounce!) */}
              <motion.g
                style={{ transformOrigin: "118px 74px" }}
                animate={
                  reduce
                    ? undefined
                    : {
                        rotate: [0, 6, -8, 5, -3, 0],
                        y: [0, 3, -7, 2, -2, 0],
                        scaleX: [1, 1.07, 0.94, 1.05, 0.98, 1],
                        scaleY: [1, 0.92, 1.08, 0.95, 1.03, 1],
                      }
                }
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.08, times: [0, 0.18, 0.42, 0.62, 0.82, 1] }}
              >
                <path
                  d="M84 72C72 72 67 57 77 49C77 35 90 25 103 29C109 18 127 18 133 29C146 25 159 35 159 49C169 57 164 72 152 72H84Z"
                  fill={`url(#hat-${uid})`}
                />
                <rect x="85" y="66" width="66" height="12" rx="6" fill="#E2E8F0" />
              </motion.g>
            </motion.g>

            {/* Right arm holding wooden spatula (stirring!) */}
            <motion.g
              style={{ transformOrigin: "152px 156px" }}
              animate={
                reduce
                  ? undefined
                  : { rotate: [0, 16, -10, 14, -6, 0], y: [0, 2, -3, 2, 0, 0] }
              }
              transition={{ ...loop4, times: [0, 0.2, 0.45, 0.65, 0.82, 1] }}
            >
              <path d="M150 156C166 154 176 144 182 136" stroke="#FFC815" strokeWidth="17" strokeLinecap="round" />
              <line x1="184" y1="138" x2="210" y2="155" stroke="#D97706" strokeWidth="5" strokeLinecap="round" />
              <rect x="206" y="150" width="14" height="8" rx="3" fill="#F59E0B" transform="rotate(32 213 154)" />
            </motion.g>
          </motion.g>
        </g>

        {/* === MEJA KOMPOR & PIRING === */}
        {/* Contact shadow under counter */}
        <ellipse cx="222" cy="232" rx="112" ry="9" fill="#020617" opacity="0.55" />
        {/* Counter body */}
        <rect x="148" y="176" width="194" height="54" rx="12" fill={`url(#counter-${uid})`} />
        <rect x="144" y="172" width="202" height="10" rx="5" fill="#334155" />

        {/* Gas burner */}
        <rect x="172" y="166" width="76" height="8" rx="3" fill="#475569" />

        {/* Animated flames under wok */}
        <motion.g
          style={{ transformOrigin: "210px 168px" }}
          animate={
            reduce
              ? undefined
              : { scaleY: [0.85, 1.32, 0.95, 1.28, 0.88, 1.15, 0.85], opacity: [0.85, 1, 0.9, 1, 0.88, 0.95, 0.85] }
          }
          transition={loop4}
        >
          <path d="M182 168C182 154 192 150 196 160C200 146 212 146 216 160C220 150 230 154 230 168H182Z" fill="#FF521B" />
          <path d="M192 168C192 158 198 156 202 162C206 152 214 152 218 162C222 156 226 159 226 168H192Z" fill="#FFD60A" />
        </motion.g>

        {/* White serving plate grounded on table */}
        <g id="serving-plate">
          <ellipse cx="304" cy="171" rx="28" ry="5" fill="#020617" opacity="0.35" />
          <ellipse cx="304" cy="168" rx="28" ry="7" fill="#F8FAFC" />
          <ellipse cx="304" cy="167" rx="19" ry="4" fill="#E2E8F0" />
        </g>

        {/* === WAJAN + GAGANG + LENGAN KIRI + NASI & TELUR MELONCAT === */}
        <motion.g
          style={{ transformOrigin: "162px 152px" }}
          animate={
            reduce
              ? undefined
              : { rotate: [0, 5, -13, 4, 18, 0], y: [0, 2, -6, 1, -2, 0] }
          }
          transition={{ ...loop4, times: [0, 0.16, 0.36, 0.56, 0.78, 1] }}
        >
          {/* Left chubby arm gripping wok handle */}
          <path d="M126 160C140 160 152 154 160 150" stroke="#FFC815" strokeWidth="16" strokeLinecap="round" />
          {/* Wok handle */}
          <path d="M150 151L176 155" stroke="#0F172A" strokeWidth="8" strokeLinecap="round" />
          <path d="M150 151L170 154" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
          {/* Wok bowl */}
          <path d="M172 146H252C250 164 234 170 212 170C190 170 174 164 172 146Z" fill={`url(#wok-${uid})`} />
          <path d="M182 146C188 134 202 128 212 128C222 128 236 134 242 146Z" fill="#FDE047" />
        </motion.g>

        {/* Jumping rice grains + sunny-side-up egg */}
        <motion.g
          animate={
            reduce
              ? undefined
              : {
                  y: [0, 4, -52, -46, 2, 0, -20, 0],
                  x: [0, 0, -4, 4, 0, 0, 90, 90],
                  opacity: [0, 0, 1, 1, 1, 0, 1, 0],
                }
          }
          transition={{ ...loop4, times: [0, 0.14, 0.34, 0.48, 0.58, 0.66, 0.82, 0.96] }}
        >
          <circle cx="196" cy="132" r="4" fill="#FFFFFF" />
          <circle cx="228" cy="130" r="4.5" fill="#FFE55C" />
          <circle cx="212" cy="126" r="3.5" fill="#FFFFFF" />
          <motion.g
            style={{ transformOrigin: "212px 124px" }}
            animate={reduce ? undefined : { rotate: [0, 0, 180, 360, 360, 360, 360, 360] }}
            transition={{ ...loop4, times: [0, 0.14, 0.34, 0.52, 0.6, 0.7, 0.85, 1] }}
          >
            <ellipse cx="212" cy="124" rx="14" ry="7.5" fill="#FFFFFF" />
            <circle cx="212" cy="124" r="4.8" fill="#FFB703" />
          </motion.g>
        </motion.g>

        {/* Rising steam curls */}
        <motion.path
          d="M196 116C190 100 202 90 196 74M224 114C218 98 230 88 224 72M246 118C240 104 252 94 246 80"
          stroke="#CFE8FF"
          strokeWidth="3.5"
          strokeLinecap="round"
          animate={reduce ? undefined : { y: [10, -14, -28], opacity: [0, 0.68, 0] }}
          transition={loop4}
        />
      </svg>
    </div>
  );
}

export function FoodStatusSvg({ status, hero = false }: { status: FoodOrderStatus; hero?: boolean }) {
  if (status === "disiapkan") {
    return <DisiapkanMascotScene hero={hero} />;
  }

  // Temporary placeholders for the other 3 scenes pending approval of "Disiapkan"
  const size = hero ? 180 : 72;
  const label =
    status === "diterima"
      ? "Diterima"
      : status === "diantar"
        ? "Diantar"
        : "Sampai";

  return (
    <div
      className={`mx-auto flex flex-col items-center justify-center rounded-full bg-[#38BDF8]/10 text-[#FFD60A] ${
        hero ? "h-[240px] w-[240px]" : "h-[72px] w-[96px]"
      }`}
    >
      <svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {status === "diterima" && <path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />}
        {status === "diantar" && <path d="M5 17H3v-6l2-5h9l4 5h3v6h-2M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0" />}
        {status === "sampai" && <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14M22 4L12 14.01l-3-3" />}
      </svg>
      {hero && <span className="mt-2 text-xs font-extrabold text-white">{label}</span>}
    </div>
  );
}
