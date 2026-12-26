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
 * 1. DITERIMA (viewBox 600x320, lantai y=280, loop 4 detik):
 * - Meja x=250..520, permukaan y=210. Koki pusat x=200.
 * - Printer x=270..340, celah x=305, y=170 (clipPath y<=170).
 * - Stempel berdiri di meja x=400.
 * - Lengan pendek gemuk strokeWidth=34 round, telapak r=22 + jempol.
 * - Kertas 1.8-2.5s = child tangan kanan; stempel 2.8-3.3s = child tangan kanan.
 */
function DiterimaScene({ reduce, slow }: { reduce: boolean | null; slow: boolean }) {
  const uid = useId().replace(/:/g, "");
  const d = slow ? 16 : 4;
  const loop4 = { duration: d, repeat: Infinity, ease: "easeInOut" as const };
  const clipSlotId = `printer-slot-${uid}`;

  return (
    <svg viewBox="0 0 600 320" fill="none" className="h-full w-full" aria-label="Animasi pesanan diterima">
      <defs>
        <radialGradient id={`cbody-${uid}`} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFE55C" />
          <stop offset="62%" stopColor="#FFC815" />
          <stop offset="100%" stopColor="#EA8A00" />
        </radialGradient>
        <linearGradient id={`chat-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`desk-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        {/* clipPath dengan batas bawah tepat di celah printer y=170 */}
        <clipPath id={clipSlotId}>
          <rect x="260" y="70" width="90" height="100" />
        </clipPath>
      </defs>

      {/* Garis lantai y=280 */}
      <line x1="20" y1="280" x2="580" y2="280" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="320" cy="285" rx="220" ry="11" fill="#38BDF8" opacity="0.05" />

      {/* Bayangan kontak */}
      <ellipse cx="200" cy="280" rx="54" ry="8" fill="#020617" opacity="0.56" />
      <ellipse cx="385" cy="280" rx="142" ry="9" fill="#020617" opacity="0.54" />

      {/* === MASKOT KOKI TAL.FOOD (pusat x=200, menempel kiri meja) === */}
      <g>
        {/* Kaki menapak di y=280 */}
        <ellipse cx="178" cy="274" rx="17" ry="9" fill="#C96D00" />
        <ellipse cx="222" cy="274" rx="17" ry="9" fill="#C96D00" />

        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={reduce ? undefined : { scaleY: [1, 1.03, 0.98, 1.03, 1], scaleX: [1, 0.98, 1.02, 0.98, 1] }}
          transition={loop4}
        >
          {/* Badan chubby */}
          <ellipse cx="200" cy="222" rx="48" ry="48" fill={`url(#cbody-${uid})`} />
          <ellipse cx="200" cy="186" rx="30" ry="6" fill="#B45309" opacity="0.34" />
          <path d="M168 200C168 192 174 188 182 188H218C226 188 232 192 232 200V256C232 266 218 272 200 272C182 272 168 266 168 256V200Z" fill="#FF6B2B" />

          {/* Grup Kepala */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 88%" }}
            animate={reduce ? undefined : { rotate: [0, 0, 4, 2, 5, 0], y: [0, 0, 2, 0, 2, 0] }}
            transition={{ ...loop4, times: [0, 0.35, 0.52, 0.65, 0.78, 1] }}
          >
            <ellipse cx="200" cy="146" rx="48" ry="42" fill={`url(#cbody-${uid})`} />
            <ellipse cx="178" cy="124" rx="16" ry="8" fill="#FFFFFF" opacity="0.28" transform="rotate(-16 178 124)" />
            <ellipse cx="170" cy="155" rx="8.5" ry="4.8" fill="#FF5A3C" opacity="0.52" />
            <ellipse cx="230" cy="155" rx="8.5" ry="4.8" fill="#FF5A3C" opacity="0.52" />
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
              animate={reduce ? undefined : { scaleY: [1, 1, 0.12, 1, 1, 1] }}
              transition={{ duration: d, repeat: Infinity, times: [0, 0.2, 0.23, 0.26, 0.74, 1] }}
            >
              <ellipse cx="184" cy="144" rx="5.5" ry="6.5" fill="#1D1A2F" />
              <circle cx="182" cy="142" r="2" fill="#FFFFFF" />
              <ellipse cx="216" cy="144" rx="5.5" ry="6.5" fill="#1D1A2F" />
              <circle cx="214" cy="142" r="2" fill="#FFFFFF" />
            </motion.g>
            <path d="M190 162C195 167 205 167 210 162" stroke="#1D1A2F" strokeWidth="3.2" strokeLinecap="round" />

            {/* Topi koki */}
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
              animate={reduce ? undefined : { rotate: [0, -2, 3, -2, 4, 0] }}
              transition={{ ...loop4, delay: slow ? 0.32 : 0.08 }}
            >
              <path d="M164 108C152 108 146 92 156 82C156 66 170 56 184 60C190 48 210 48 216 60C230 56 244 66 244 82C254 92 248 108 236 108H164Z" fill={`url(#chat-${uid})`} />
              <rect x="166" y="102" width="68" height="11" rx="5.5" fill="#E2E8F0" />
            </motion.g>
          </motion.g>
        </motion.g>
      </g>

      {/* === MEJA KASIR x=250..520, permukaan y=210 (membal saat dicap 2.8-3.3s) === */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={reduce ? undefined : { scaleY: [1, 1, 1, 1, 0.94, 1.03, 1], scaleX: [1, 1, 1, 1, 1.02, 0.99, 1] }}
        transition={{ ...loop4, times: [0, 0.5, 0.72, 0.78, 0.82, 0.9, 1] }}
      >
        <rect x="250" y="210" width="270" height="70" rx="12" fill={`url(#desk-${uid})`} />
        <rect x="246" y="204" width="278" height="10" rx="5" fill="#334155" />

        {/* Printer x=270..340, celah di x=305, y=170 */}
        <rect x="270" y="168" width="70" height="38" rx="8" fill="#334155" />
        <rect x="282" y="167" width="46" height="6" rx="3" fill="#0B0F17" />
        <motion.circle
          cx="328"
          cy="187"
          r="3.8"
          fill="#22C55E"
          animate={reduce ? undefined : { opacity: [0.25, 1, 0.25, 1, 0.25, 1, 0.65] }}
          transition={{ duration: d, repeat: Infinity, times: [0, 0.08, 0.16, 0.24, 0.3, 0.36, 1] }}
        />

        {/* Kertas naik dari celah printer (0-1.4s -> ujung atas y=115), clipPath batas y=170 */}
        <g clipPath={`url(#${clipSlotId})`}>
          <motion.g
            animate={
              reduce
                ? undefined
                : {
                    y: [55, 36, 18, 0, 0, 0],
                    opacity: [1, 1, 1, 1, 0, 0],
                  }
            }
            transition={{ ...loop4, times: [0, 0.12, 0.24, 0.35, 0.45, 0.46] }}
          >
            <path d="M284 170H326V115L320 119L314 115L308 119L302 115L296 119L290 115L284 119V170Z" fill="#F8FAFC" />
            <line x1="291" y1="130" x2="319" y2="130" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="291" y1="142" x2="314" y2="142" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="291" y1="154" x2="317" y2="154" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          </motion.g>
        </g>

        {/* Kertas diletakkan di meja x=370 (mulai 2.5s), dicap (3s -> centang hijau), geser ke belakang meja memudar */}
        <motion.g
          animate={
            reduce
              ? undefined
              : {
                  x: [0, 0, 0, 0, 0, 88],
                  y: [0, 0, 0, 0, 0, -10],
                  opacity: [0, 0, 1, 1, 1, 0],
                }
          }
          transition={{ ...loop4, times: [0, 0.61, 0.625, 0.78, 0.84, 0.99] }}
        >
          <rect x="342" y="198" width="56" height="8" rx="2" fill="#F8FAFC" />
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
            animate={reduce ? undefined : { scale: [0, 0, 1.28, 1, 0], opacity: [0, 0, 1, 1, 0] }}
            transition={{ ...loop4, times: [0, 0.76, 0.81, 0.9, 0.99] }}
          >
            <circle cx="370" cy="182" r="14" fill="#22C55E" />
            <path d="M363 182L368 187L377 177" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          </motion.g>
        </motion.g>

        {/* Stempel diam di x=400 (hanya terlihat saat TIDAK dipegang tangan kanan) */}
        <motion.g
          animate={reduce ? undefined : { opacity: [1, 1, 0, 0, 1, 1] }}
          transition={{ ...loop4, times: [0, 0.68, 0.7, 0.88, 0.9, 1] }}
        >
          <rect x="386" y="194" width="28" height="10" rx="4" fill="#FFD60A" />
          <rect x="394" y="176" width="12" height="19" rx="4" fill="#38BDF8" />
          <circle cx="400" cy="172" r="9" fill="#0EA5E9" />
        </motion.g>
      </motion.g>

      {/* === TANGAN KIRI CHUBBY (pangkal di dalam bahu x=178, y=208, menahan kertas di meja 2.5-3.3s) === */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "0% 50%" }}
        animate={
          reduce
            ? undefined
            : {
                x: [0, 0, 0, 118, 118, 0],
                y: [0, 0, 0, -6, -6, 0],
              }
        }
        transition={{ ...loop4, times: [0, 0.56, 0.62, 0.66, 0.82, 0.94] }}
      >
        <path d="M178 208 Q 204 206 232 204" stroke="#FFC815" strokeWidth="34" strokeLinecap="round" fill="none" />
        {/* Telapak bulat r=22 + jempol menempel di ujung lengan */}
        <circle cx="232" cy="204" r="22" fill="#FFE55C" />
        <ellipse cx="228" cy="186" rx="9" ry="7" fill="#FFE55C" />
      </motion.g>

      {/* === TANGAN KANAN CHUBBY (pangkal di dalam bahu x=216, y=208) === */}
      {/* Kertas (1.8-2.5s) dan stempel (2.8-3.3s) menjadi CHILD dari grup tangan ini! */}
      <motion.g
        animate={
          reduce
            ? undefined
            : {
                x: [0, 0, 72, 72, 136, 162, 136, 136, 162, 0],
                y: [0, 0, -88, -76, -8, -8, -28, -4, -8, 0],
              }
        }
        transition={{ ...loop4, times: [0, 0.34, 0.45, 0.5, 0.62, 0.69, 0.74, 0.8, 0.89, 1] }}
      >
        {/* Lengan pendek gemuk strokeWidth=34 round */}
        <path d="M216 208 Q 226 206 234 204" stroke="#FFC815" strokeWidth="34" strokeLinecap="round" fill="none" />
        {/* Telapak bulat r=22 + jempol menempel di ujung lengan */}
        <circle cx="234" cy="204" r="22" fill="#FFE55C" />
        <ellipse cx="230" cy="186" rx="9" ry="7" fill="#FFE55C" />

        {/* CHILD 1: Kertas tersobek menempel di tangan kanan (1.8-2.5s) */}
        <motion.g
          animate={reduce ? undefined : { opacity: [0, 0, 1, 1, 0, 0] }}
          transition={{ ...loop4, times: [0, 0.44, 0.45, 0.61, 0.625, 1] }}
        >
          <path d="M214 204H256V250L250 246L244 250L238 246L232 250L226 246L220 250L214 246V204Z" fill="#F8FAFC" />
          <line x1="221" y1="216" x2="249" y2="216" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="221" y1="228" x2="244" y2="228" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>

        {/* CHILD 2: Stempel dipegang tangan kanan (2.8-3.3s) */}
        <motion.g
          animate={reduce ? undefined : { opacity: [0, 0, 1, 1, 0, 0] }}
          transition={{ ...loop4, times: [0, 0.68, 0.7, 0.88, 0.9, 1] }}
        >
          <rect x="220" y="218" width="28" height="10" rx="4" fill="#FFD60A" />
          <rect x="228" y="200" width="12" height="19" rx="4" fill="#38BDF8" />
          <circle cx="234" cy="196" r="9" fill="#0EA5E9" />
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
 * 4. SAMPAI (loop 4 detik):
 * Koki meletakkan piring di meja, maskot Rental.in (Kosi) di sofa menaruh stik,
 * matanya berbinar, lalu keduanya tos! Konfeti kecil muncul.
 */
function SampaiScene({ reduce }: { reduce: boolean | null }) {
  const uid = useId().replace(/:/g, "");
  const loop4 = { duration: 4, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <svg viewBox="0 0 360 250" fill="none" className="h-full w-full" aria-label="Animasi pesanan sampai">
      <defs>
        <radialGradient id={`sbody-${uid}`} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFE55C" />
          <stop offset="62%" stopColor="#FFC815" />
          <stop offset="100%" stopColor="#EA8A00" />
        </radialGradient>
        <radialGradient id={`kbody-${uid}`} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#C4B5FD" />
        </radialGradient>
      </defs>

      {/* Confetti burst when they high-five */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduce ? undefined : { opacity: [0, 0, 1, 1, 0], y: [12, 12, -16, -6, 6], scale: [0.4, 0.4, 1.1, 1, 0.6] }}
        transition={{ ...loop4, times: [0, 0.48, 0.65, 0.82, 1] }}
      >
        <circle cx="152" cy="70" r="4" fill="#FFD60A" />
        <rect x="176" y="54" width="7" height="7" rx="1.5" fill="#38BDF8" />
        <circle cx="204" cy="64" r="3.5" fill="#FF7A2F" />
        <rect x="184" y="84" width="6" height="6" rx="1.5" fill="#FFD60A" />
        <circle cx="164" cy="92" r="3" fill="#CFE8FF" />
      </motion.g>

      {/* Floor shadow */}
      <ellipse cx="180" cy="222" rx="136" ry="9" fill="#020617" opacity="0.54" />

      {/* Center low coffee table with plate */}
      <rect x="142" y="180" width="76" height="40" rx="8" fill="#1E293B" />
      <rect x="136" y="174" width="88" height="9" rx="4.5" fill="#334155" />
      <ellipse cx="180" cy="172" rx="26" ry="6" fill="#F8FAFC" />
      <path d="M162 172C162 158 198 158 198 172H162Z" fill="#FFD60A" />

      {/* LEFT: Tal.Food Chef mascot */}
      <g>
        <ellipse cx="86" cy="216" rx="13" ry="7" fill="#C96D00" />
        <ellipse cx="116" cy="216" rx="13" ry="7" fill="#C96D00" />
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={reduce ? undefined : { y: [0, 0, -6, 0, 0], scaleY: [1, 1, 1.05, 0.96, 1] }}
          transition={{ ...loop4, times: [0, 0.45, 0.62, 0.78, 1] }}
        >
          <ellipse cx="101" cy="174" rx="36" ry="36" fill={`url(#sbody-${uid})`} />
          <path d="M78 158C78 152 84 148 90 148H112C118 148 124 152 124 158V198C124 205 114 210 101 210C88 210 78 205 78 198V158Z" fill="#FF6B2B" />
          {/* Head */}
          <ellipse cx="101" cy="112" rx="36" ry="32" fill={`url(#sbody-${uid})`} />
          <ellipse cx="79" cy="118" rx="6.5" ry="3.8" fill="#FF5A3C" opacity="0.5" />
          <ellipse cx="123" cy="118" rx="6.5" ry="3.8" fill="#FF5A3C" opacity="0.5" />
          <ellipse cx="89" cy="110" rx="4.5" ry="5.5" fill="#1D1A2F" />
          <circle cx="87.5" cy="108" r="1.6" fill="#FFFFFF" />
          <ellipse cx="113" cy="110" rx="4.5" ry="5.5" fill="#1D1A2F" />
          <circle cx="111.5" cy="108" r="1.6" fill="#FFFFFF" />
          <path d="M93 123C97 127 105 127 109 123" stroke="#1D1A2F" strokeWidth="2.6" strokeLinecap="round" />
          {/* Hat */}
          <path d="M73 82C64 82 60 70 68 63C68 52 79 44 89 47C94 39 108 39 113 47C123 44 134 52 134 63C142 70 138 82 129 82H73Z" fill="#F8FAFC" />
          <rect x="74" y="77" width="54" height="8" rx="4" fill="#CBD5E1" />

          {/* High-five arm */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "10% 80%" }}
            animate={reduce ? undefined : { rotate: [16, 16, -48, -40, 16] }}
            transition={{ ...loop4, times: [0, 0.35, 0.58, 0.72, 1] }}
          >
            <path d="M128 158C144 148 158 134 166 122" stroke="#FFC815" strokeWidth="14" strokeLinecap="round" />
          </motion.g>
        </motion.g>
      </g>

      {/* RIGHT: Rental.in Gamer Mascot (Kosi) on sofa */}
      <g>
        {/* Sofa behind Kosi */}
        <rect x="220" y="138" width="96" height="78" rx="18" fill="#1E293B" />
        <rect x="216" y="176" width="104" height="40" rx="12" fill="#334155" />

        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={reduce ? undefined : { y: [0, 0, -10, 0, 0], scaleY: [1, 1, 1.06, 0.94, 1] }}
          transition={{ ...loop4, times: [0, 0.45, 0.62, 0.78, 1] }}
        >
          {/* Kosi chubby body */}
          <ellipse cx="264" cy="172" rx="34" ry="34" fill={`url(#kbody-${uid})`} />
          {/* Kosi head */}
          <ellipse cx="264" cy="116" rx="36" ry="32" fill={`url(#kbody-${uid})`} />
          {/* Headset */}
          <path d="M228 116C228 92 244 80 264 80C284 80 300 92 300 116" stroke="#1E293B" strokeWidth="8" strokeLinecap="round" />
          <rect x="222" y="106" width="12" height="24" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <rect x="294" y="106" width="12" height="24" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          {/* Sparkly eyes */}
          <ellipse cx="252" cy="114" rx="4.5" ry="5.5" fill="#1D1A2F" />
          <circle cx="250.5" cy="112" r="1.8" fill="#FFFFFF" />
          <ellipse cx="276" cy="114" rx="4.5" ry="5.5" fill="#1D1A2F" />
          <circle cx="274.5" cy="112" r="1.8" fill="#FFFFFF" />
          <path d="M256 127C260 131 268 131 272 127" stroke="#1D1A2F" strokeWidth="2.6" strokeLinecap="round" />

          {/* High-five arm */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "90% 80%" }}
            animate={reduce ? undefined : { rotate: [-14, -14, 48, 40, -14] }}
            transition={{ ...loop4, times: [0, 0.35, 0.58, 0.72, 1] }}
          >
            <path d="M236 158C220 148 206 134 198 122" stroke="#F1F5F9" strokeWidth="14" strokeLinecap="round" />
          </motion.g>
        </motion.g>

        {/* Game controller placed on sofa arm */}
        <rect x="278" y="170" width="28" height="14" rx="7" fill="#F8FAFC" />
        <circle cx="286" cy="177" r="2.2" fill="#0B0F17" />
        <circle cx="298" cy="177" r="2.2" fill="#38BDF8" />
      </g>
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
