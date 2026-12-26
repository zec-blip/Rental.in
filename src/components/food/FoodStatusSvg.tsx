"use client";

import { useId } from "react";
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
 * 1. DITERIMA (loop 4 detik):
 * Koki di meja kasir. Struk keluar dari printer (0-1.3s), ditarik tangan koki (1.3-2.2s),
 * dibaca sambil mengangguk (2.2-2.9s), dicap "cetok" sampai meja & printer membal (2.9-4s).
 */
function DiterimaScene({ reduce }: { reduce: boolean | null }) {
  const uid = useId().replace(/:/g, "");
  const loop4 = { duration: 4, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <svg viewBox="0 0 360 250" fill="none" className="h-full w-full" aria-label="Animasi pesanan diterima">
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
      </defs>

      {/* Subtle floor reflection */}
      <ellipse cx="180" cy="222" rx="135" ry="12" fill="#38BDF8" opacity="0.06" />
      {/* Contact shadows */}
      <ellipse cx="116" cy="218" rx="44" ry="8" fill="#020617" opacity="0.55" />
      <ellipse cx="236" cy="220" rx="92" ry="8" fill="#020617" opacity="0.52" />

      {/* CHEF MASCOT */}
      <g>
        {/* Feet grounded */}
        <ellipse cx="98" cy="215" rx="14" ry="8" fill="#C96D00" />
        <ellipse cx="134" cy="215" rx="14" ry="8" fill="#C96D00" />

        {/* Body + Head breathing group */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={reduce ? undefined : { scaleY: [1, 1.03, 0.98, 1.04, 1], scaleX: [1, 0.98, 1.02, 0.97, 1] }}
          transition={loop4}
        >
          {/* Chubby torso */}
          <ellipse cx="116" cy="172" rx="42" ry="40" fill={`url(#cbody-${uid})`} />
          {/* Ambient occlusion under chin */}
          <ellipse cx="116" cy="144" rx="28" ry="6" fill="#B45309" opacity="0.32" />
          {/* Apron */}
          <path d="M90 156C90 150 96 146 102 146H130C136 146 142 150 142 156V198C142 206 130 212 116 212C102 212 90 206 90 198V156Z" fill="#FF6B2B" />

          {/* HEAD GROUP (eyes, cheeks, mouth, hat ALL inside!) */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 85%" }}
            animate={reduce ? undefined : { rotate: [0, 0, 5, -3, 6, 0], y: [0, 0, 3, -1, 2, 0] }}
            transition={{ ...loop4, times: [0, 0.3, 0.5, 0.62, 0.78, 1] }}
          >
            {/* Head */}
            <ellipse cx="116" cy="108" rx="42" ry="37" fill={`url(#cbody-${uid})`} />
            {/* Subsurface warm rim highlight */}
            <path d="M80 112C82 132 100 142 118 142" stroke="#FF7A2F" strokeWidth="3" opacity="0.35" strokeLinecap="round" />
            {/* Soft gloss top-left */}
            <ellipse cx="98" cy="88" rx="14" ry="7" fill="#FFFFFF" opacity="0.28" transform="rotate(-18 98 88)" />

            {/* Rosy cheeks */}
            <ellipse cx="89" cy="116" rx="7.5" ry="4.2" fill="#FF5A3C" opacity="0.52" />
            <ellipse cx="143" cy="116" rx="7.5" ry="4.2" fill="#FF5A3C" opacity="0.52" />

            {/* Eyes (blinking cleanly with fill-box!) */}
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
              animate={reduce ? undefined : { scaleY: [1, 1, 0.1, 1, 1, 1, 0.1, 1] }}
              transition={{ duration: 4, repeat: Infinity, times: [0, 0.2, 0.23, 0.26, 0.72, 0.75, 0.78, 0.81] }}
            >
              <ellipse cx="101" cy="106" rx="5" ry="6" fill="#1D1A2F" />
              <circle cx="99.5" cy="104" r="1.8" fill="#FFFFFF" />
              <ellipse cx="131" cy="106" rx="5" ry="6" fill="#1D1A2F" />
              <circle cx="129.5" cy="104" r="1.8" fill="#FFFFFF" />
            </motion.g>

            {/* Smile mouth (NO nose!) */}
            <path d="M107 121C112 126 120 126 125 121" stroke="#1D1A2F" strokeWidth="3" strokeLinecap="round" />

            {/* Chef hat inside head group */}
            <motion.g
              style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
              animate={reduce ? undefined : { rotate: [0, -2, 4, -2, 5, 0] }}
              transition={{ ...loop4, delay: 0.06 }}
            >
              <path d="M84 74C73 74 69 60 78 52C78 39 90 30 102 34C108 24 124 24 130 34C142 30 154 39 154 52C163 60 159 74 148 74H84Z" fill={`url(#chat-${uid})`} />
              <rect x="85" y="69" width="62" height="10" rx="5" fill="#E2E8F0" />
            </motion.g>
          </motion.g>
        </motion.g>

        {/* Right arm with stamp ("cetok"!) */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "10% 30%" }}
          animate={reduce ? undefined : { rotate: [0, 0, -14, -24, 22, -4, 0], y: [0, 0, -6, -12, 10, 0, 0] }}
          transition={{ ...loop4, times: [0, 0.35, 0.52, 0.66, 0.78, 0.88, 1] }}
        >
          <path d="M148 156C166 154 180 148 192 146" stroke="#FFC815" strokeWidth="15" strokeLinecap="round" />
          {/* Stamp handle */}
          <rect x="188" y="130" width="10" height="18" rx="4" fill="#38BDF8" />
          <rect x="181" y="146" width="24" height="8" rx="3" fill="#FFD60A" />
        </motion.g>
      </g>

      {/* CASHIER DESK + PRINTER + RECEIPT (bounces on stamp!) */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={reduce ? undefined : { scaleY: [1, 1, 1, 1, 0.94, 1.03, 1], scaleX: [1, 1, 1, 1, 1.04, 0.98, 1] }}
        transition={{ ...loop4, times: [0, 0.4, 0.65, 0.75, 0.8, 0.89, 1] }}
      >
        <rect x="158" y="168" width="156" height="50" rx="10" fill={`url(#desk-${uid})`} />
        <rect x="154" y="162" width="164" height="10" rx="5" fill="#334155" />

        {/* Printer */}
        <rect x="234" y="132" width="66" height="32" rx="7" fill="#334155" />
        <rect x="244" y="140" width="46" height="6" rx="3" fill="#0F172A" />
        <circle cx="288" cy="154" r="3" fill="#22C55E" />

        {/* Paper receipt rolling out */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 0%" }}
          animate={reduce ? undefined : { scaleY: [0.1, 1, 1, 1, 0.1], x: [0, 0, -48, -48, 0], opacity: [0, 1, 1, 1, 0] }}
          transition={{ ...loop4, times: [0, 0.32, 0.56, 0.88, 1] }}
        >
          <path d="M248 134H286V102L281 106L276 102L271 106L266 102L261 106L256 102L251 106L248 102V134Z" fill="#F8FAFC" />
          <line x1="254" y1="114" x2="280" y2="114" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="254" y1="122" x2="274" y2="122" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>

        {/* Stamp checkmark pop */}
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
          animate={reduce ? undefined : { scale: [0, 0, 0, 1.3, 1, 0], opacity: [0, 0, 0, 1, 1, 0] }}
          transition={{ ...loop4, times: [0, 0.65, 0.75, 0.81, 0.92, 1] }}
        >
          <circle cx="212" cy="146" r="14" fill="#FFD60A" />
          <path d="M206 146L210.5 150.5L218.5 142" stroke="#0B0F17" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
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
 * 3. DIANTAR (loop 4 detik):
 * Koki berlari kecil, kaki bergantian menapak lantai, nampan di atas tangan,
 * makanan bergoyang tapi tidak jatuh, latar TV & meja rental bergeser, debu kecil di kaki.
 */
function DiantarScene({ reduce }: { reduce: boolean | null }) {
  const uid = useId().replace(/:/g, "");
  const loop4 = { duration: 4, repeat: Infinity, ease: "linear" as const };
  const trot = { duration: 0.66, repeat: Infinity, ease: "easeInOut" as const };

  return (
    <svg viewBox="0 0 360 250" fill="none" className="h-full w-full" aria-label="Animasi koki mengantar pesanan">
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

      {/* Scrolling rental studio TVs & desks background */}
      <motion.g animate={reduce ? undefined : { x: [0, -180] }} transition={loop4} opacity="0.55">
        {[20, 140, 260, 380, 500].map((x) => (
          <g key={x}>
            <rect x={x} y="66" width="66" height="40" rx="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.2" />
            <rect x={x + 8} y="74" width="50" height="24" rx="3" fill="#1E293B" />
            <rect x={x - 6} y="156" width="78" height="12" rx="4" fill="#1E293B" />
          </g>
        ))}
      </motion.g>

      {/* Floor line + reflection */}
      <line x1="20" y1="218" x2="340" y2="218" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="176" cy="222" rx="90" ry="8" fill="#38BDF8" opacity="0.06" />

      {/* Small dust puffs behind running feet */}
      <motion.g animate={reduce ? undefined : { x: [0, -28], opacity: [0.65, 0], scale: [0.6, 1.3] }} transition={{ duration: 0.7, repeat: Infinity }}>
        <circle cx="136" cy="214" r="6" fill="#CBD5E1" opacity="0.45" />
        <circle cx="122" cy="210" r="4" fill="#CFE8FF" opacity="0.4" />
      </motion.g>

      {/* Contact shadow widening/shrinking */}
      <motion.ellipse
        cx="176" cy="218" rx="42" ry="7" fill="#020617" opacity="0.54"
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduce ? undefined : { scaleX: [1, 0.86, 1] }}
        transition={trot}
      />

      {/* Running legs alternating on floor */}
      <motion.ellipse
        cx="162" cy="212" rx="14" ry="8" fill="#C96D00"
        animate={reduce ? undefined : { x: [-8, 12, -8], y: [0, -5, 0] }}
        transition={trot}
      />
      <motion.ellipse
        cx="190" cy="212" rx="14" ry="8" fill="#C96D00"
        animate={reduce ? undefined : { x: [12, -8, 12], y: [-5, 0, -5] }}
        transition={trot}
      />

      {/* Bouncing chef body + head */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
        animate={reduce ? undefined : { y: [0, -9, 0], rotate: [2, 6, 2] }}
        transition={trot}
      >
        <ellipse cx="176" cy="172" rx="40" ry="38" fill={`url(#rbody-${uid})`} />
        <ellipse cx="176" cy="144" rx="26" ry="5" fill="#B45309" opacity="0.32" />
        <path d="M150 156C150 150 156 146 162 146H190C196 146 202 150 202 156V198C202 206 190 212 176 212C162 212 150 206 150 198V156Z" fill="#FF6B2B" />

        {/* HEAD GROUP */}
        <motion.g style={{ transformBox: "fill-box", transformOrigin: "50% 85%" }}>
          <ellipse cx="178" cy="108" rx="40" ry="35" fill={`url(#rbody-${uid})`} />
          <ellipse cx="154" cy="116" rx="7" ry="4" fill="#FF5A3C" opacity="0.5" />
          <ellipse cx="204" cy="116" rx="7" ry="4" fill="#FF5A3C" opacity="0.5" />
          <ellipse cx="170" cy="106" rx="4.8" ry="5.8" fill="#1D1A2F" />
          <circle cx="168.5" cy="104" r="1.7" fill="#FFFFFF" />
          <ellipse cx="196" cy="106" rx="4.8" ry="5.8" fill="#1D1A2F" />
          <circle cx="194.5" cy="104" r="1.7" fill="#FFFFFF" />
          <path d="M174 120C178 124 186 124 190 120" stroke="#1D1A2F" strokeWidth="2.8" strokeLinecap="round" />

          {/* Chef hat bouncing */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
            animate={reduce ? undefined : { rotate: [-4, 6, -4] }}
            transition={{ ...trot, delay: 0.06 }}
          >
            <path d="M148 75C138 75 134 62 142 54C142 42 154 34 166 37C172 28 186 28 192 37C204 34 214 42 214 54C222 62 218 75 208 75H148Z" fill={`url(#rhat-${uid})`} />
            <rect x="149" y="70" width="58" height="9" rx="4.5" fill="#E2E8F0" />
          </motion.g>
        </motion.g>

        {/* Arm holding tray + wobbling food & drink */}
        <path d="M200 156C216 154 226 146 234 138" stroke="#FFC815" strokeWidth="14" strokeLinecap="round" />
        <motion.g
          style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}
          animate={reduce ? undefined : { rotate: [-3, 3, -3] }}
          transition={trot}
        >
          <rect x="206" y="134" width="66" height="6" rx="3" fill="#F8FAFC" />
          <path d="M214 134C214 118 242 118 242 134H214Z" fill="#FFD60A" />
          {/* Drink cup with gentle caustic shimmer */}
          <rect x="248" y="114" width="16" height="20" rx="3" fill="#38BDF8" />
          <path d="M254 114L259 102" stroke="#FFD60A" strokeWidth="3" strokeLinecap="round" />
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

  return (
    <div
      className={`relative mx-auto flex items-center justify-center overflow-hidden ${
        hero ? "h-[320px] w-full max-w-[560px]" : "h-[76px] w-[108px]"
      }`}
      style={hero ? FEATHER_MASK : undefined}
    >
      {status === "diterima" && <DiterimaScene reduce={reduce} />}
      {status === "disiapkan" && <DisiapkanScene reduce={reduce} />}
      {status === "diantar" && <DiantarScene reduce={reduce} />}
      {status === "sampai" && <SampaiScene reduce={reduce} />}
    </div>
  );
}
