"use client";

import { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export type FoodOrderStatus = "diterima" | "disiapkan" | "diantar" | "sampai";

export const STATUS_STEPS: { key: FoodOrderStatus; label: string; desc: string }[] = [
  { key: "diterima", label: "Diterima", desc: "Koki menerima & mencap struk pesanan kamu." },
  { key: "disiapkan", label: "Disiapkan", desc: "Koki Tal.Food sedang memasak pesanan kamu." },
  { key: "diantar", label: "Diantar", desc: "Koki mengantar pesanan menuju meja PS." },
  { key: "sampai", label: "Sampai", desc: "Pesanan tiba! Selamat mabar." },
];

const FEATHER_MASK = {
  maskImage: "radial-gradient(ellipse 92% 88% at 50% 52%, #000 64%, transparent 100%)",
  WebkitMaskImage: "radial-gradient(ellipse 92% 88% at 50% 52%, #000 64%, transparent 100%)",
};

/**
 * 1. DITERIMA (viewBox 600x320, lantai y=280, loop 3 detik):
 * - TANPA stempel, TANPA meja kasir, TANPA printer.
 * - Koki besar di tengah memegang SATU kertas pesanan dengan kedua tangan (1 grup).
 * - 0-0.6s: koki melihat kertas, berkedip.
 * - 0.6-1.2s: mata membesar berbinar, badan gepeng ancang-ancang.
 * - 1.2-2.0s: lompat girang mengangkat kertas, centang hijau besar "pop", percikan bintang.
 * - 2.0-3.0s: mendarat gepeng, bergoyang jelly, mengangguk, kembali ke awal.
 */
function DiterimaScene({ reduce, slow }: { reduce: boolean | null; slow: boolean }) {
  const uid = useId().replace(/:/g, "");
  const d = slow ? 12 : 3;
  const loop3 = { duration: d, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <svg viewBox="0 0 600 320" fill="none" className="h-full w-full" aria-label="Animasi pesanan diterima">
      <defs>
        <radialGradient id={`cbody-${uid}`} cx="32%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#FFF07C" />
          <stop offset="56%" stopColor="#FFC815" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id={`chat-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="75%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`capron-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF8A3D" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
      </defs>

      {/* Pantulan samar di lantai */}
      <ellipse cx="300" cy="286" rx="140" ry="12" fill="#38BDF8" opacity="0.08" />

      {/* Bayangan lantai lembut (mengecil & memudar saat melompat 1.2-2.0s) */}
      <motion.ellipse
        cx="300"
        cy="280"
        rx="68"
        ry="10"
        fill="#020617"
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={
          reduce
            ? { opacity: 0.55 }
            : {
                scaleX: [1, 1, 1.16, 0.72, 1.18, 0.94, 1],
                opacity: [0.58, 0.58, 0.68, 0.28, 0.68, 0.52, 0.58],
              }
        }
        transition={{ ...loop3, times: [0, 0.2, 0.38, 0.56, 0.72, 0.86, 1] }}
      />

      {/* Percikan bintang saat lompat girang (1.2-2.0s) */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={
          reduce
            ? { opacity: 0 }
            : { opacity: [0, 0, 1, 1, 0], scale: [0.4, 0.4, 1.2, 1, 0.5], y: [10, 10, -14, -4, 6] }
        }
        transition={{ ...loop3, times: [0, 0.38, 0.54, 0.68, 0.82] }}
      >
        <path d="M196 106L200 94L204 106L216 110L204 114L200 126L196 114L184 110Z" fill="#FFD60A" />
        <path d="M404 96L407 87L410 96L419 99L410 102L407 111L404 102L395 99Z" fill="#38BDF8" />
        <circle cx="222" cy="72" r="5" fill="#CFE8FF" />
        <circle cx="384" cy="70" r="4.5" fill="#FFD60A" />
      </motion.g>

      {/* === KOKI BESAR DI TENGAH (x=300) === */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={
          reduce
            ? undefined
            : {
                y: [0, 0, 4, -36, 4, -4, 0],
                scaleX: [1, 1, 1.13, 0.9, 1.15, 0.95, 1],
                scaleY: [1, 1, 0.88, 1.12, 0.86, 1.05, 1],
              }
        }
        transition={{ ...loop3, times: [0, 0.2, 0.38, 0.56, 0.72, 0.86, 1] }}
      >
        {/* Kaki gemuk menapak */}
        <ellipse cx="272" cy="272" rx="19" ry="10" fill="#B45309" />
        <ellipse cx="328" cy="272" rx="19" ry="10" fill="#B45309" />

        {/* Badan bulat dengan shading radialGradient + rim light biru kanan */}
        <ellipse cx="300" cy="214" rx="58" ry="56" fill={`url(#cbody-${uid})`} />
        <path d="M352 184C360 206 356 234 342 252" stroke="#38BDF8" strokeWidth="3.5" opacity="0.55" strokeLinecap="round" />
        {/* Celemek */}
        <path d="M262 190C262 182 269 178 278 178H322C331 178 338 182 338 190V250C338 262 321 268 300 268C279 268 262 262 262 250V190Z" fill={`url(#capron-${uid})`} />
        {/* AO di bawah dagu */}
        <ellipse cx="300" cy="176" rx="36" ry="7" fill="#92400E" opacity="0.38" />
        {/* AO di pangkal bahu */}
        <ellipse cx="248" cy="196" rx="10" ry="16" fill="#B45309" opacity="0.28" />
        <ellipse cx="352" cy="196" rx="10" ry="16" fill="#B45309" opacity="0.28" />

        {/* === GRUP KEPALA (mata, pipi, mulut, topi, AO bawah topi) === */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 88%" }}
          animate={reduce ? undefined : { rotate: [0, 0, -2, 0, 5, -3, 0], y: [0, 0, 2, -2, 3, -1, 0] }}
          transition={{ ...loop3, times: [0, 0.2, 0.36, 0.56, 0.76, 0.88, 1] }}
        >
          <ellipse cx="300" cy="128" rx="56" ry="48" fill={`url(#cbody-${uid})`} />
          {/* Rim light biru tipis di kanan kepala */}
          <path d="M348 102C358 118 356 142 342 158" stroke="#38BDF8" strokeWidth="3.5" opacity="0.55" strokeLinecap="round" />
          {/* Kilap putih kiri atas kepala */}
          <ellipse cx="274" cy="102" rx="19" ry="9" fill="#FFFFFF" opacity="0.32" transform="rotate(-18 274 102)" />
          {/* AO lembut di bawah topi */}
          <ellipse cx="300" cy="86" rx="44" ry="7" fill="#92400E" opacity="0.32" />
          {/* Pipi merona */}
          <ellipse cx="264" cy="140" rx="10" ry="5.5" fill="#FF5A3C" opacity="0.55" />
          <ellipse cx="336" cy="140" rx="10" ry="5.5" fill="#FF5A3C" opacity="0.55" />

          {/* Mata berkedip (0-0.6s) lalu membesar berbinar (0.6-1.2s) */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            animate={
              reduce
                ? undefined
                : {
                    scaleY: [1, 0.12, 1, 1.25, 1.2, 1, 1],
                    scaleX: [1, 1.05, 1, 1.2, 1.15, 1, 1],
                    y: [0, 2, 0, -2, -2, 0, 0],
                  }
            }
            transition={{ ...loop3, times: [0, 0.12, 0.18, 0.34, 0.62, 0.8, 1] }}
          >
            <ellipse cx="280" cy="128" rx="6.5" ry="7.8" fill="#1D1A2F" />
            <circle cx="278" cy="125" r="2.6" fill="#FFFFFF" />
            <ellipse cx="320" cy="128" rx="6.5" ry="7.8" fill="#1D1A2F" />
            <circle cx="318" cy="125" r="2.6" fill="#FFFFFF" />
          </motion.g>

          {/* Senyum ceria (tanpa hidung) */}
          <path d="M288 148C294 155 306 155 312 148" stroke="#1D1A2F" strokeWidth="3.5" strokeLinecap="round" />

          {/* Topi koki */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
            animate={reduce ? undefined : { rotate: [0, 0, -4, 4, -3, 2, 0], y: [0, 0, 2, -5, 2, -1, 0] }}
            transition={{ ...loop3, delay: slow ? 0.24 : 0.06 }}
          >
            <path d="M258 84C244 84 238 66 250 54C250 36 266 24 282 28C288 14 312 14 318 28C334 24 350 36 350 54C362 66 356 84 342 84H258Z" fill={`url(#chat-${uid})`} />
            <rect x="260" y="77" width="80" height="12" rx="6" fill="#E2E8F0" />
          </motion.g>
        </motion.g>

        {/* === SATU GRUP: KEDUA TANGAN CHUBBY + SATU KERTAS PESANAN (tidak pernah lepas!) === */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 80%" }}
          animate={reduce ? undefined : { y: [0, 0, 4, -18, 2, -3, 0], rotate: [0, 0, -2, 0, 2, -1, 0] }}
          transition={{ ...loop3, times: [0, 0.2, 0.38, 0.56, 0.72, 0.86, 1] }}
        >
          {/* Kertas pesanan di tengah depan */}
          <rect x="262" y="184" width="76" height="62" rx="8" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
          <line x1="274" y1="200" x2="326" y2="200" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          <line x1="274" y1="212" x2="318" y2="212" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
          <line x1="274" y1="224" x2="312" y2="224" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />

          {/* Centang hijau besar "pop" di kertas (1.2-2.0s) */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            animate={reduce ? { scale: 1, opacity: 1 } : { scale: [0, 0, 1.35, 1, 1, 0], opacity: [0, 0, 1, 1, 1, 0] }}
            transition={{ ...loop3, times: [0, 0.4, 0.5, 0.58, 0.86, 0.98] }}
          >
            <circle cx="300" cy="215" r="22" fill="#22C55E" />
            <path d="M290 215L297 222L312 206" stroke="#FFFFFF" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          </motion.g>

          {/* Lengan kiri pendek gemuk strokeWidth=34 + telapak r=22 memegang tepi kiri kertas */}
          <path d="M242 198 Q 250 206 258 214" stroke="#FFC815" strokeWidth="34" strokeLinecap="round" fill="none" />
          <circle cx="258" cy="214" r="22" fill="#FFE55C" />

          {/* Lengan kanan pendek gemuk strokeWidth=34 + telapak r=22 memegang tepi kanan kertas */}
          <path d="M358 198 Q 350 206 342 214" stroke="#FFC815" strokeWidth="34" strokeLinecap="round" fill="none" />
          <circle cx="342" cy="214" r="22" fill="#FFE55C" />
        </motion.g>
      </motion.g>
    </svg>
  );
}

/**
 * 2. DISIAPKAN (loop 4 detik):
 * - Semua bagian wajah (mata, pipi, mulut, topi) di dalam SATU grup kepala dengan transformBox: fill-box
 * - Tidak ada hidung
 * - Api keluar tetap dari lubang kompor (pangkal tidak bergerak)
 * - Wajan selalu dipegang tangan kiri di atas api, telur & nasi selalu kembali ke dalam wajan
 */
function DisiapkanScene({ reduce }: { reduce: boolean | null }) {
  const uid = useId().replace(/:/g, "");
  const loop4 = { duration: 4, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <svg viewBox="0 0 360 250" fill="none" className="h-full w-full" aria-label="Animasi koki Tal.Food menyiapkan pesanan">
      <defs>
        <radialGradient id={`dbody-${uid}`} cx="36%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFE55C" />
          <stop offset="62%" stopColor="#FFC815" />
          <stop offset="100%" stopColor="#EA8A00" />
        </radialGradient>
        <linearGradient id={`dhat-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`dapron-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF7A2F" />
          <stop offset="100%" stopColor="#D9380A" />
        </linearGradient>
        <linearGradient id={`dcounter-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id={`dwok-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <radialGradient id={`fireglow-${uid}`} cx="50%" cy="60%" r="50%">
          <stop offset="0%" stopColor="#FF7A2F" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#FF7A2F" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Warm fire bounce light */}
      <ellipse cx="212" cy="142" rx="115" ry="70" fill={`url(#fireglow-${uid})`} />

      {/* Floor reflections & contact shadows */}
      <ellipse cx="180" cy="226" rx="140" ry="11" fill="#38BDF8" opacity="0.05" />
      <motion.ellipse
        cx="112"
        cy="222"
        rx="44"
        ry="8"
        fill="#020617"
        opacity="0.56"
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduce ? undefined : { scaleX: [1, 1.03, 1.1, 0.94, 1.08, 1] }}
        transition={{ ...loop4, times: [0, 0.25, 0.52, 0.68, 0.84, 1] }}
      />
      <ellipse cx="236" cy="224" rx="92" ry="8" fill="#020617" opacity="0.52" />

      {/* === CHEF MASCOT === */}
      <g>
        {/* Feet firmly grounded */}
        <ellipse cx="94" cy="218" rx="14" ry="8" fill="#C96D00" />
        <ellipse cx="130" cy="218" rx="14" ry="8" fill="#C96D00" />

        {/* Body group (volume preserving squash/stretch at feet) */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={
            reduce
              ? undefined
              : {
                  scaleY: [1, 1.03, 0.97, 0.91, 1.06, 0.96, 1.02, 1],
                  scaleX: [1, 0.98, 1.03, 1.09, 0.95, 1.04, 0.98, 1],
                }
          }
          transition={{ ...loop4, times: [0, 0.22, 0.4, 0.52, 0.66, 0.8, 0.92, 1] }}
        >
          {/* Chubby torso */}
          <ellipse cx="112" cy="176" rx="42" ry="40" fill={`url(#dbody-${uid})`} />
          {/* Ambient occlusion under chin */}
          <ellipse cx="112" cy="146" rx="28" ry="6" fill="#B45309" opacity="0.34" />
          {/* Warm fire bounce rim on right side of belly */}
          <path d="M142 156C150 170 150 186 142 200" stroke="#FF9B42" strokeWidth="4" opacity="0.45" strokeLinecap="round" />
          {/* Apron */}
          <path d="M86 158C86 152 92 148 98 148H126C132 148 138 152 138 158V202C138 210 126 216 112 216C98 216 86 210 86 202V158Z" fill={`url(#dapron-${uid})`} />

          {/* === HEAD GROUP: ALL facial features + hat live inside! === */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 88%" }}
            animate={reduce ? undefined : { rotate: [0, 2, -2, -5, 4, 0] }}
            transition={{ ...loop4, times: [0, 0.24, 0.46, 0.64, 0.84, 1] }}
          >
            {/* Head */}
            <ellipse cx="112" cy="108" rx="42" ry="37" fill={`url(#dbody-${uid})`} />
            {/* Top-left key light gloss */}
            <ellipse cx="94" cy="88" rx="14" ry="7" fill="#FFFFFF" opacity="0.28" transform="rotate(-16 94 88)" />
            {/* Fire bounce on right cheek edge */}
            <path d="M144 96C152 108 150 122 140 132" stroke="#FF9B42" strokeWidth="3.5" opacity="0.45" strokeLinecap="round" />

            {/* Rosy cheeks */}
            <ellipse cx="86" cy="116" rx="7.5" ry="4.2" fill="#FF5A3C" opacity="0.52" />
            <ellipse cx="138" cy="116" rx="7.5" ry="4.2" fill="#FF5A3C" opacity="0.52" />

            {/* Eyes: look up toward flying egg at 2-3.2s + blink */}
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
              animate={
                reduce
                  ? undefined
                  : {
                      x: [0, 0, 2, 4, 4, 0],
                      y: [0, 0, 0, -3.5, -1, 0],
                      scaleY: [1, 0.12, 1, 1, 1, 1],
                    }
              }
              transition={{ duration: 4, repeat: Infinity, times: [0, 0.18, 0.24, 0.62, 0.8, 1] }}
            >
              <ellipse cx="97" cy="106" rx="5" ry="6" fill="#1D1A2F" />
              <circle cx="95.5" cy="104" r="1.8" fill="#FFFFFF" />
              <ellipse cx="127" cy="106" rx="5" ry="6" fill="#1D1A2F" />
              <circle cx="125.5" cy="104" r="1.8" fill="#FFFFFF" />
            </motion.g>

            {/* Smile mouth (NO nose!) */}
            <path d="M103 121C108 126 116 126 121 121" stroke="#1D1A2F" strokeWidth="3" strokeLinecap="round" />

            {/* Matte chef hat bouncing softly inside head group */}
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
              animate={reduce ? undefined : { rotate: [0, -2, 3, -6, 5, 0], y: [0, 0, 1, -4, 1, 0] }}
              transition={{ ...loop4, delay: 0.06, times: [0, 0.24, 0.44, 0.62, 0.82, 1] }}
            >
              <path d="M80 74C69 74 65 60 74 52C74 39 86 30 98 34C104 24 120 24 126 34C138 30 150 39 150 52C159 60 155 74 144 74H80Z" fill={`url(#dhat-${uid})`} />
              <rect x="81" y="69" width="62" height="10" rx="5" fill="#E2E8F0" />
            </motion.g>
          </motion.g>

          {/* Right arm holding spatula (stirs at 1-2s) */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "10% 35%" }}
            animate={reduce ? undefined : { rotate: [0, 0, 14, -10, 14, -8, 0, 0] }}
            transition={{ ...loop4, times: [0, 0.22, 0.3, 0.38, 0.46, 0.54, 0.72, 1] }}
          >
            <path d="M142 158C158 156 168 148 176 140" stroke="#FFC815" strokeWidth="15" strokeLinecap="round" />
            <line x1="176" y1="141" x2="206" y2="156" stroke="#B45309" strokeWidth="4.8" strokeLinecap="round" />
            <rect x="202" y="151" width="13" height="7" rx="2.5" fill="#F59E0B" transform="rotate(28 208 154)" />
          </motion.g>
        </motion.g>
      </g>

      {/* === STOVE COUNTER & BURNER === */}
      <rect x="150" y="176" width="186" height="48" rx="10" fill={`url(#dcounter-${uid})`} />
      <rect x="146" y="170" width="194" height="10" rx="5" fill="#334155" />
      {/* Burner grate */}
      <rect x="176" y="164" width="72" height="7" rx="3" fill="#475569" />
      {/* Ambient occlusion under wok */}
      <ellipse cx="212" cy="166" rx="36" ry="4" fill="#020617" opacity="0.45" />

      {/* Flames STRICTLY anchored at burner holes (base NEVER moves!) */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={reduce ? undefined : { scaleY: [0.85, 1.25, 1.05, 1.32, 0.95, 1.12, 0.85] }}
        transition={loop4}
      >
        <path d="M186 165C186 155 194 152 198 159C202 149 212 149 216 159C220 152 228 155 228 165H186Z" fill="#FF521B" />
        <path d="M196 165C196 158 201 156 204 160C208 154 214 154 218 160C221 156 225 158 225 165H196Z" fill="#FFD60A" />
      </motion.g>

      {/* Plate grounded on right side of counter */}
      <ellipse cx="304" cy="170" rx="26" ry="4.5" fill="#020617" opacity="0.35" />
      <ellipse cx="304" cy="167" rx="26" ry="6.5" fill="#F8FAFC" />
      <ellipse cx="304" cy="166" rx="18" ry="3.5" fill="#CBD5E1" />

      {/* === LEFT ARM + WOK HANDLE + WOK BOWL (always joined & seated over flame!) === */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "14% 50%" }}
        animate={reduce ? undefined : { x: [0, 0, 5, -5, 4, -2, 0, 0], rotate: [0, 0, 2, -2, -10, 4, -2, 0] }}
        transition={{ ...loop4, times: [0, 0.25, 0.34, 0.42, 0.56, 0.72, 0.86, 1] }}
      >
        {/* Left chubby arm permanently attached to handle */}
        <path d="M128 160C140 160 150 156 158 152" stroke="#FFC815" strokeWidth="14" strokeLinecap="round" />
        {/* Wok handle */}
        <path d="M150 152L175 153" stroke="#0F172A" strokeWidth="7.5" strokeLinecap="round" />
        <path d="M150 152L168 153" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
        {/* Glossy wok bowl */}
        <path d="M172 146H252C250 163 234 168 212 168C190 168 174 163 172 146Z" fill={`url(#dwok-${uid})`} />
        {/* Sharp metallic specular highlight */}
        <path d="M180 153C190 161 206 163 220 161" stroke="#94A3B8" strokeWidth="2.2" opacity="0.55" strokeLinecap="round" />
        {/* Rice mound inside wok */}
        <path d="M182 146C188 135 202 130 212 130C222 130 236 135 242 146Z" fill="#FDE047" />
      </motion.g>

      {/* Sunny-side-up egg + rice grains: toss up from wok (2-3.2s) & ALWAYS land back in wok (3.2-4s)! */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={
          reduce
            ? undefined
            : {
                y: [0, 0, -3, -2, -52, -46, 3, -4, 0],
                rotate: [0, 0, 0, 0, 180, 360, 360, 360, 360],
                scaleX: [1, 1, 1, 1, 0.96, 1, 1.18, 0.92, 1],
                scaleY: [1, 1, 1, 1, 1.04, 1, 0.8, 1.08, 1],
              }
        }
        transition={{ ...loop4, times: [0, 0.25, 0.36, 0.48, 0.62, 0.72, 0.82, 0.9, 1] }}
      >
        <ellipse cx="212" cy="134" rx="14" ry="7" fill="#FFFFFF" />
        <circle cx="212" cy="134" r="4.8" fill="#FFB703" />
      </motion.g>

      {/* Subtle steam curling up from wok */}
      <motion.path
        d="M196 122C190 108 202 98 196 84M228 120C222 106 234 96 228 82"
        stroke="#CFE8FF"
        strokeWidth="3"
        strokeLinecap="round"
        animate={reduce ? undefined : { y: [8, -10, -22], opacity: [0, 0.65, 0] }}
        transition={loop4}
      />
    </svg>
  );
}

/**
 * 3. DIANTAR (viewBox 600x320, lantai y=280):
 * - 5 ubin selebar 200px (masing-masing 1 TV + 1 meja), geser linear x: 0 -> -200 dalam 2 detik (tanpa sambungan!).
 * - Langkah 0.8 detik: kaki bergantian maju menapak, mundur di lantai, terangkat 14px, maju lagi.
 * - Nampan di telapak tangan di depan badan, bergoyang maks ±3 derajat.
 * - Debu 3 bulatan lembut muncul saat kaki menapak di belakang tumit.
 */
function DiantarScene({ reduce, slow }: { reduce: boolean | null; slow: boolean }) {
  const uid = useId().replace(/:/g, "");
  const bgDur = slow ? 8 : 2;
  const stepDur = slow ? 3.2 : 0.8;
  const dustDur = slow ? 1.6 : 0.4;

  return (
    <svg viewBox="0 0 600 320" fill="none" className="h-full w-full" aria-label="Animasi koki mengantar pesanan">
      <defs>
        <radialGradient id={`rbody-${uid}`} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFE55C" />
          <stop offset="62%" stopColor="#FFC815" />
          <stop offset="100%" stopColor="#EA8A00" />
        </radialGradient>
        <linearGradient id={`rhat-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
      </defs>

      {/* Latar 5 ubin x 200px (1 TV + 1 meja), geser x: 0 -> -200 LINEAR, 2 detik (tanpa lompatan!) */}
      <motion.g
        animate={reduce ? undefined : { x: [0, -200] }}
        transition={{ duration: bgDur, repeat: Infinity, ease: "linear" }}
        opacity="0.65"
      >
        {[0, 200, 400, 600, 800].map((tx) => (
          <g key={tx} transform={`translate(${tx}, 0)`}>
            {/* 1 TV */}
            <rect x="46" y="74" width="108" height="62" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
            <rect x="56" y="84" width="88" height="42" rx="4" fill="#1E293B" />
            <rect x="92" y="136" width="16" height="16" rx="2" fill="#334155" />
            {/* 1 Meja rental */}
            <rect x="28" y="206" width="144" height="14" rx="5" fill="#334155" />
            <rect x="38" y="220" width="14" height="60" rx="3" fill="#1E293B" />
            <rect x="148" y="220" width="14" height="60" rx="3" fill="#1E293B" />
          </g>
        ))}
      </motion.g>

      {/* Garis lantai penuh menyambung di y=280 */}
      <line x1="0" y1="280" x2="600" y2="280" stroke="#475569" strokeWidth="3" />
      <ellipse cx="290" cy="285" rx="140" ry="8" fill="#38BDF8" opacity="0.06" />

      {/* Debu kecil 3 bulatan lembut: stagger fade-in -> drift -> fade-out (jelas & tidak kedip-kedip) */}
      <g>
        {[
          { cx: 244, cy: 274, r: 10, fill: "#F1F5F9", delay: 0 },
          { cx: 228, cy: 266, r: 7.5, fill: "#CFE8FF", delay: slow ? 1.12 : 0.28 },
          { cx: 214, cy: 275, r: 6, fill: "#E2E8F0", delay: slow ? 2.24 : 0.56 },
        ].map((p, i) => (
          <motion.circle
            key={i}
            cx={p.cx}
            cy={p.cy}
            r={p.r}
            fill={p.fill}
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            animate={
              reduce
                ? { opacity: 0 }
                : {
                    x: [0, -14, -36],
                    scale: [0.5, 1.0, 1.3],
                    opacity: [0, 0.72, 0],
                  }
            }
            transition={{
              duration: dustDur * 2.2,
              repeat: Infinity,
              ease: "easeOut",
              delay: p.delay,
              times: [0, 0.25, 1],
            }}
          />
        ))}
      </g>

      {/* Bayangan kontak di y=280 */}
      <motion.ellipse
        cx="290" cy="280" rx="52" ry="8" fill="#020617" opacity="0.54"
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduce ? undefined : { scaleX: [1.08, 0.88, 1.08, 0.88, 1.08] }}
        transition={{ duration: stepDur, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Kaki 1 (0.8s siklus: maju menapak, mundur lantai, terangkat 14px, maju lagi) */}
      <motion.ellipse
        cx="290" cy="272" rx="16" ry="8" fill="#C96D00"
        animate={
          reduce
            ? undefined
            : {
                x: [22, -22, 0, 22],
                y: [0, 0, -14, 0],
              }
        }
        transition={{ duration: stepDur, repeat: Infinity, ease: "easeInOut", times: [0, 0.5, 0.75, 1] }}
      />
      {/* Kaki 2 (beda setengah siklus = 0.4s) */}
      <motion.ellipse
        cx="290" cy="272" rx="16" ry="8" fill="#B45309"
        animate={
          reduce
            ? undefined
            : {
                x: [-22, 0, 22, -22],
                y: [0, -14, 0, 0],
              }
        }
        transition={{ duration: stepDur, repeat: Infinity, ease: "easeInOut", times: [0, 0.25, 0.5, 1] }}
      />

      {/* Badan turun gepeng saat menapak, naik melar saat melayang */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={
          reduce
            ? undefined
            : {
                y: [2, -10, 2, -10, 2],
                scaleX: [1.05, 0.96, 1.05, 0.96, 1.05],
                scaleY: [0.95, 1.05, 0.95, 1.05, 0.95],
              }
        }
        transition={{ duration: stepDur, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Badan chubby */}
        <ellipse cx="290" cy="222" rx="46" ry="46" fill={`url(#rbody-${uid})`} />
        <ellipse cx="290" cy="186" rx="28" ry="6" fill="#B45309" opacity="0.32" />
        <path d="M258 200C258 192 264 188 272 188H308C316 188 322 192 322 200V256C322 266 308 272 290 272C272 272 258 266 258 256V200Z" fill="#FF6B2B" />

        {/* Kepala menghadap kanan */}
        <g>
          <ellipse cx="296" cy="146" rx="46" ry="40" fill={`url(#rbody-${uid})`} />
          <ellipse cx="276" cy="124" rx="14" ry="7" fill="#FFFFFF" opacity="0.28" transform="rotate(-14 276 124)" />
          <ellipse cx="276" cy="154" rx="8" ry="4.5" fill="#FF5A3C" opacity="0.48" />
          <ellipse cx="326" cy="154" rx="8" ry="4.5" fill="#FF5A3C" opacity="0.52" />
          <ellipse cx="294" cy="144" rx="5" ry="6" fill="#1D1A2F" />
          <circle cx="292.5" cy="142" r="1.8" fill="#FFFFFF" />
          <ellipse cx="322" cy="144" rx="5" ry="6" fill="#1D1A2F" />
          <circle cx="320.5" cy="142" r="1.8" fill="#FFFFFF" />
          <path d="M300 160C305 165 314 165 319 160" stroke="#1D1A2F" strokeWidth="3" strokeLinecap="round" />

          {/* Topi menyusul 0.08 detik */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
            animate={reduce ? undefined : { rotate: [-4, 5, -4, 5, -4] }}
            transition={{ duration: stepDur, repeat: Infinity, ease: "easeInOut", delay: slow ? 0.32 : 0.08 }}
          >
            <path d="M262 110C250 110 245 94 254 84C254 70 268 60 282 64C288 52 306 52 312 64C326 60 338 70 338 84C348 94 342 110 330 110H262Z" fill={`url(#rhat-${uid})`} />
            <rect x="263" y="104" width="66" height="10" rx="5" fill="#E2E8F0" />
          </motion.g>
        </g>

        {/* Lengan tersambung dari bahu ke telapak tangan di depan badan + nampan bergoyang maks ±3 deg */}
        <path d="M318 202C340 202 356 194 368 184" stroke="#FFC815" strokeWidth="16" strokeLinecap="round" />
        <circle cx="370" cy="183" r="9" fill="#FFE55C" />
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "20% 100%" }}
          animate={reduce ? undefined : { rotate: [-3, 3, -3] }}
          transition={{ duration: stepDur, repeat: Infinity, ease: "easeInOut" }}
        >
          <rect x="338" y="176" width="90" height="8" rx="4" fill="#F8FAFC" />
          {/* Piring makanan */}
          <ellipse cx="368" cy="175" rx="22" ry="4.5" fill="#CBD5E1" />
          <path d="M350 175C350 156 386 156 386 175H350Z" fill="#FFD60A" />
          {/* Gelas minuman es jelas */}
          <path d="M398 148H422L418 176H402L398 148Z" fill="#38BDF8" />
          <rect x="396" y="144" width="28" height="5" rx="2.5" fill="#FFFFFF" />
          <path d="M412 144L420 128" stroke="#FFD60A" strokeWidth="3.5" strokeLinecap="round" />
        </motion.g>
      </motion.g>
    </svg>
  );
}

/**
 * 4. SAMPAI (viewBox 600x320, lantai y=280, loop 3 detik, cepat dan heboh):
 * - 0-0.5s: piring mendarat di meja, meja & makanan membal.
 * - 0.5-1.0s: maskot gamer KOSI (kucing putih + telinga + headphone) kaget senang, mata berbinar bintang.
 * - 1.0-1.8s: keduanya lompat tinggi & tos di udara dengan kilatan bintang di titik tos.
 * - 1.8-2.4s: mendarat gepeng, konfeti menyembur lalu jatuh, hati melayang naik.
 * - 2.4-3.0s: gamer menggigit makanan, pipi menggembung, koki goyang pinggul.
 */
function SampaiScene({ reduce }: { reduce: boolean | null }) {
  const uid = useId().replace(/:/g, "");
  const loop3 = { duration: 3, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <svg viewBox="0 0 600 320" fill="none" className="h-full w-full" aria-label="Animasi pesanan sampai">
      <defs>
        <radialGradient id={`sbody-${uid}`} cx="32%" cy="24%" r="76%">
          <stop offset="0%" stopColor="#FFF07C" />
          <stop offset="58%" stopColor="#FFC815" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <radialGradient id={`kbody-${uid}`} cx="34%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#A5B4FC" />
        </radialGradient>
      </defs>

      {/* Pantulan samar di lantai */}
      <ellipse cx="300" cy="286" rx="220" ry="12" fill="#38BDF8" opacity="0.06" />
      <ellipse cx="300" cy="280" rx="215" ry="9" fill="#020617" opacity="0.54" />

      {/* Kilatan bintang besar di titik tos (1.0-1.8s) */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduce ? { opacity: 0 } : { scale: [0, 0, 1.45, 0.9, 0], opacity: [0, 0, 1, 0.8, 0] }}
        transition={{ ...loop3, times: [0, 0.42, 0.52, 0.62, 0.72] }}
      >
        <path d="M300 72L308 94L330 102L308 110L300 132L292 110L270 102L292 94Z" fill="#FFD60A" />
      </motion.g>

      {/* Konfeti menyembur lalu jatuh (1.8-2.4s) & hati melayang naik */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduce ? { opacity: 0 } : { opacity: [0, 0, 1, 1, 0], y: [8, 8, -28, 12, 34] }}
        transition={{ ...loop3, times: [0, 0.52, 0.66, 0.82, 0.96] }}
      >
        <circle cx="240" cy="86" r="5" fill="#FFD60A" />
        <rect x="276" y="64" width="8" height="8" rx="2" fill="#38BDF8" />
        <circle cx="328" cy="68" r="5" fill="#FF7A2F" />
        <rect x="358" y="88" width="8" height="8" rx="2" fill="#FFD60A" />
        <circle cx="294" cy="96" r="4.5" fill="#CFE8FF" />
      </motion.g>
      <motion.path
        d="M300 78C300 71 290 71 290 78C290 85 300 92 300 92C300 92 310 85 310 78C310 71 300 71 300 78Z"
        fill="#FF5A3C"
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduce ? { opacity: 0 } : { y: [18, 18, -22, -40], scale: [0.4, 0.4, 1.15, 0.8], opacity: [0, 0, 1, 0] }}
        transition={{ ...loop3, times: [0, 0.55, 0.78, 0.96] }}
      />

      {/* Meja tengah + piring mendarat & membal (0-0.5s) */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={reduce ? undefined : { scaleY: [0.92, 1.05, 1, 1, 0.96, 1] }}
        transition={{ ...loop3, times: [0, 0.14, 0.25, 0.62, 0.72, 0.85] }}
      >
        <rect x="234" y="218" width="132" height="62" rx="10" fill="#1E293B" />
        <rect x="226" y="210" width="148" height="12" rx="6" fill="#334155" />
        <ellipse cx="300" cy="206" rx="40" ry="9" fill="#F8FAFC" />
        <ellipse cx="288" cy="203" rx="12" ry="4" fill="#FFFFFF" opacity="0.65" />
        <path d="M270 206C270 184 330 184 330 206H270Z" fill="#FFD60A" />
      </motion.g>

      {/* === KIRI: MASKOT KOKI TAL.FOOD === */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={
          reduce
            ? undefined
            : {
                y: [0, 4, -40, 4, 0, 0],
                scaleX: [1, 1.1, 0.9, 1.14, 0.96, 1],
                scaleY: [1, 0.9, 1.1, 0.88, 1.04, 1],
                rotate: [0, 0, 0, 0, -5, 5, 0],
              }
        }
        transition={{ ...loop3, times: [0, 0.24, 0.5, 0.68, 0.82, 0.92, 1] }}
      >
        <ellipse cx="148" cy="272" rx="16" ry="9" fill="#B45309" />
        <ellipse cx="188" cy="272" rx="16" ry="9" fill="#B45309" />
        <ellipse cx="168" cy="218" rx="48" ry="46" fill={`url(#sbody-${uid})`} />
        <path d="M138 198C138 190 144 186 152 186H184C192 186 198 190 198 198V248C198 258 184 264 168 264C152 264 138 258 138 248V198Z" fill="#FF6B2B" />
        <ellipse cx="168" cy="178" rx="28" ry="6" fill="#92400E" opacity="0.34" />

        {/* Kepala Koki */}
        <g>
          <ellipse cx="168" cy="136" rx="46" ry="40" fill={`url(#sbody-${uid})`} />
          <path d="M208 112C216 126 214 146 202 162" stroke="#38BDF8" strokeWidth="3" opacity="0.55" strokeLinecap="round" />
          <ellipse cx="148" cy="114" rx="15" ry="7" fill="#FFFFFF" opacity="0.32" transform="rotate(-16 148 114)" />
          <ellipse cx="138" cy="146" rx="8" ry="4.5" fill="#FF5A3C" opacity="0.52" />
          <ellipse cx="198" cy="146" rx="8" ry="4.5" fill="#FF5A3C" opacity="0.52" />
          <ellipse cx="152" cy="136" rx="5.5" ry="6.5" fill="#1D1A2F" />
          <circle cx="150" cy="134" r="2" fill="#FFFFFF" />
          <ellipse cx="184" cy="136" rx="5.5" ry="6.5" fill="#1D1A2F" />
          <circle cx="182" cy="134" r="2" fill="#FFFFFF" />
          <path d="M158 152C163 158 173 158 178 152" stroke="#1D1A2F" strokeWidth="3" strokeLinecap="round" />
          <path d="M132 100C120 100 116 84 126 74C126 60 138 50 152 54C158 42 178 42 184 54C198 50 210 60 210 74C220 84 216 100 204 100H132Z" fill="#F8FAFC" />
          <rect x="134" y="94" width="68" height="10" rx="5" fill="#CBD5E1" />
        </g>

        {/* Lengan pendek gemuk tos strokeWidth=34 + telapak r=22 */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "10% 80%" }}
          animate={reduce ? undefined : { rotate: [20, 20, -48, -42, 20] }}
          transition={{ ...loop3, times: [0, 0.25, 0.5, 0.62, 0.82] }}
        >
          <path d="M204 196 Q 232 180 256 164" stroke="#FFC815" strokeWidth="34" strokeLinecap="round" fill="none" />
          <circle cx="256" cy="164" r="22" fill="#FFE55C" />
        </motion.g>
      </motion.g>

      {/* === KANAN: MASKOT RENTAL.IN (KUCING PUTIH + TELINGA + HEADPHONE) === */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={
          reduce
            ? undefined
            : {
                y: [0, 4, -44, 4, 0, 0],
                scaleX: [1, 1.1, 0.9, 1.14, 0.96, 1],
                scaleY: [1, 0.9, 1.1, 0.88, 1.04, 1],
              }
        }
        transition={{ ...loop3, times: [0, 0.24, 0.5, 0.68, 0.82, 1] }}
      >
        {/* Kaki */}
        <ellipse cx="412" cy="272" rx="16" ry="9" fill="#94A3B8" />
        <ellipse cx="452" cy="272" rx="16" ry="9" fill="#94A3B8" />
        {/* Badan kucing putih */}
        <ellipse cx="432" cy="218" rx="46" ry="44" fill={`url(#kbody-${uid})`} />
        <ellipse cx="432" cy="178" rx="28" ry="6" fill="#94A3B8" opacity="0.28" />

        {/* Kepala kucing putih + telinga + headphone */}
        <g>
          {/* Telinga kucing kiri & kanan (berdiri saat kaget senang!) */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
            animate={reduce ? undefined : { scaleY: [0.9, 1.15, 1.1, 1] }}
            transition={{ ...loop3, times: [0, 0.26, 0.55, 1] }}
          >
            <path d="M394 114L402 74L426 102Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
            <path d="M402 106L406 86L418 100Z" fill="#FDA4AF" />
            <path d="M470 114L462 74L438 102Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
            <path d="M462 106L458 86L446 100Z" fill="#FDA4AF" />
          </motion.g>

          <ellipse cx="432" cy="138" rx="46" ry="40" fill={`url(#kbody-${uid})`} />
          <path d="M472 114C480 130 478 150 464 164" stroke="#38BDF8" strokeWidth="3.5" opacity="0.6" strokeLinecap="round" />
          <ellipse cx="412" cy="116" rx="14" ry="7" fill="#FFFFFF" opacity="0.5" transform="rotate(-16 412 116)" />

          {/* Headphone gaming */}
          <path d="M386 138C386 108 406 94 432 94C458 94 478 108 478 138" stroke="#1E293B" strokeWidth="10" strokeLinecap="round" />
          <rect x="378" y="124" width="16" height="32" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
          <rect x="470" y="124" width="16" height="32" rx="8" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />

          {/* Pipi menggembung saat makan (2.4-3.0s) */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            animate={reduce ? undefined : { scale: [1, 1, 1, 1.35, 1.25] }}
            transition={{ ...loop3, times: [0, 0.4, 0.72, 0.86, 1] }}
          >
            <ellipse cx="402" cy="148" rx="8" ry="4.8" fill="#FF8FB8" opacity="0.6" />
            <ellipse cx="462" cy="148" rx="8" ry="4.8" fill="#FF8FB8" opacity="0.6" />
          </motion.g>

          {/* Mata berbinar */}
          <ellipse cx="416" cy="138" rx="5.5" ry="6.5" fill="#1D1A2F" />
          <circle cx="414" cy="135" r="2.2" fill="#FFFFFF" />
          <ellipse cx="448" cy="138" rx="5.5" ry="6.5" fill="#1D1A2F" />
          <circle cx="446" cy="135" r="2.2" fill="#FFFFFF" />
          <path d="M422 154C427 160 437 160 442 154" stroke="#1D1A2F" strokeWidth="3" strokeLinecap="round" />
        </g>

        {/* Lengan pendek gemuk tos strokeWidth=34 + telapak r=22 */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "90% 80%" }}
          animate={reduce ? undefined : { rotate: [-20, -20, 48, 42, -20] }}
          transition={{ ...loop3, times: [0, 0.25, 0.5, 0.62, 0.82] }}
        >
          <path d="M396 196 Q 368 180 344 164" stroke="#F1F5F9" strokeWidth="34" strokeLinecap="round" fill="none" />
          <circle cx="344" cy="164" r="22" fill="#FFFFFF" />
        </motion.g>
      </motion.g>
    </svg>
  );
}

export function FoodStatusSvg({ status, hero = false }: { status: FoodOrderStatus; hero?: boolean }) {
  const reduce = useReducedMotion();
  const [slow, setSlow] = useState(false);
  const isDev = process.env.NODE_ENV === "development";

  return (
    <div className="mx-auto flex flex-col items-center gap-2">
      <div
        className={`relative mx-auto flex items-center justify-center overflow-hidden ${
          hero ? "h-[320px] w-full max-w-[600px]" : "h-[76px] w-[108px]"
        }`}
        style={hero ? FEATHER_MASK : undefined}
      >
        {status === "diterima" && <DiterimaScene reduce={reduce} slow={slow} />}
        {status === "disiapkan" && <DisiapkanScene reduce={reduce} />}
        {status === "diantar" && <DiantarScene reduce={reduce} slow={slow} />}
        {status === "sampai" && <SampaiScene reduce={reduce} />}
      </div>
      {hero && isDev && (status === "diterima" || status === "diantar") && (
        <button
          type="button"
          onClick={() => setSlow((s) => !s)}
          className={`cursor-pointer rounded-full border px-3 py-1 text-[10px] font-extrabold transition-colors ${
            slow
              ? "border-[#FFD60A] bg-[#FFD60A] text-[#0B0F17]"
              : "border-white/20 bg-white/5 text-slate-300 hover:text-white"
          }`}
        >
          {slow ? "Lambat 0.25x: AKTIF" : "Lambat 0.25x"}
        </button>
      )}
    </div>
  );
}
