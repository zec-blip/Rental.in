"use client";

import { motion } from "motion/react";

export type FoodOrderStatus = "diterima" | "disiapkan" | "diantar" | "sampai";

export const STATUS_STEPS: { key: FoodOrderStatus; label: string; desc: string }[] = [
  { key: "diterima", label: "Diterima", desc: "Pesanan sudah masuk ke kasir & dapur." },
  { key: "disiapkan", label: "Disiapkan", desc: "Koki sedang memasak pesanan kamu." },
  { key: "diantar", label: "Diantar", desc: "Kurir menuju meja PS kamu." },
  { key: "sampai", label: "Sampai", desc: "Pesanan tiba! Selamat mabar." },
];

export function FoodStatusSvg({ status }: { status: FoodOrderStatus }) {
  const loop4 = { duration: 4, repeat: Infinity, ease: "easeInOut" as const };

  if (status === "diterima") {
    // Struk keluar dari mesin, lalu dicap centang (loop 4 detik)
    return (
      <svg width="88" height="72" viewBox="0 0 110 90" fill="none" aria-hidden="true">
        {/* Mesin kasir */}
        <rect x="20" y="16" width="70" height="22" rx="6" fill="#1E293B" stroke="#38BDF8" strokeWidth="2.5" />
        <rect x="30" y="25" width="50" height="5" rx="2.5" fill="#0B0F17" />
        {/* Struk keluar */}
        <motion.g
          style={{ transformOrigin: "55px 28px" }}
          animate={{ y: [-10, 0, 22, 22, -10], opacity: [0, 1, 1, 1, 0] }}
          transition={{ ...loop4, times: [0, 0.2, 0.55, 0.88, 1] }}
        >
          <path d="M35 26H75V60L70 56L65 60L60 56L55 60L50 56L45 60L40 56L35 60V26Z" fill="#F8FAFC" stroke="#0B0F17" strokeWidth="2" />
          <line x1="42" y1="36" x2="68" y2="36" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="42" y1="43" x2="62" y2="43" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
        </motion.g>
        {/* Cap centang kuning */}
        <motion.g
          style={{ transformOrigin: "72px 58px" }}
          animate={{ scale: [0, 0, 1.25, 1, 0], opacity: [0, 0, 1, 1, 0] }}
          transition={{ ...loop4, times: [0, 0.48, 0.62, 0.86, 1] }}
        >
          <circle cx="72" cy="58" r="13" fill="#FFD60A" stroke="#0B0F17" strokeWidth="2.5" />
          <path d="M66 58L70.5 62.5L78.5 54" stroke="#0B0F17" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </motion.g>
      </svg>
    );
  }

  if (status === "disiapkan") {
    // Bahan masuk wajan, diaduk, api menyala, dituang ke piring, uap naik (loop 4 detik)
    return (
      <svg width="88" height="72" viewBox="0 0 110 90" fill="none" aria-hidden="true">
        {/* Api menyala */}
        <motion.path
          d="M36 70C36 62 42 58 44 65C46 56 54 57 54 66C57 60 63 63 61 70H36Z"
          fill="#FFD60A"
          style={{ transformOrigin: "48px 70px" }}
          animate={{ scaleY: [0.8, 1.25, 0.9, 1.2, 0.8], opacity: [0.8, 1, 0.9, 1, 0.8] }}
          transition={loop4}
        />
        {/* Bahan masuk */}
        <motion.g
          animate={{ y: [-24, 4, 4, -8, -24], opacity: [0, 1, 1, 0, 0] }}
          transition={{ ...loop4, times: [0, 0.22, 0.55, 0.78, 1] }}
        >
          <circle cx="40" cy="40" r="4" fill="#38BDF8" />
          <circle cx="52" cy="37" r="4.5" fill="#FFD60A" />
          <circle cx="47" cy="43" r="3.5" fill="#FFFFFF" />
        </motion.g>
        {/* Wajan mengayun */}
        <motion.g
          style={{ transformOrigin: "68px 52px" }}
          animate={{ rotate: [0, -8, 10, -14, 0] }}
          transition={{ ...loop4, times: [0, 0.28, 0.52, 0.76, 1] }}
        >
          <path d="M22 48H68C68 58 59 62 45 62C31 62 22 58 22 48Z" fill="#334155" stroke="#0B0F17" strokeWidth="2.5" />
          <path d="M68 51L92 44" stroke="#38BDF8" strokeWidth="5" strokeLinecap="round" />
        </motion.g>
        {/* Uap naik */}
        <motion.path
          d="M36 28C33 23 39 20 36 14M52 26C49 21 55 18 52 12"
          stroke="#CFE8FF"
          strokeWidth="2.6"
          strokeLinecap="round"
          animate={{ y: [6, -6, -12], opacity: [0, 1, 0] }}
          transition={loop4}
        />
      </svg>
    );
  }

  if (status === "diantar") {
    // Kurir membawa nampan, berjalan melewati deretan TV, mendekati meja PS (loop 4 detik)
    return (
      <svg width="88" height="72" viewBox="0 0 110 90" fill="none" aria-hidden="true">
        {/* Deretan TV */}
        <rect x="12" y="14" width="24" height="16" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
        <rect x="44" y="14" width="24" height="16" rx="3" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
        <rect x="76" y="14" width="24" height="16" rx="3" fill="#0F172A" stroke="#FFD60A" strokeWidth="2" />
        {/* Lantai */}
        <line x1="8" y1="74" x2="102" y2="74" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        {/* Kurir bawa nampan */}
        <motion.g
          animate={{ x: [-20, 40, 40, -20] }}
          transition={{ ...loop4, times: [0, 0.72, 0.9, 1] }}
        >
          <circle cx="32" cy="44" r="6" fill="#FFD60A" stroke="#0B0F17" strokeWidth="2" />
          <rect x="25" y="51" width="14" height="18" rx="4" fill="#38BDF8" stroke="#0B0F17" strokeWidth="2" />
          {/* Nampan */}
          <line x1="38" y1="54" x2="54" y2="54" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <path d="M41 53C41 47 51 47 51 53H41Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="1.8" />
        </motion.g>
        {/* Meja PS kanan */}
        <rect x="86" y="54" width="16" height="20" rx="2" fill="#1E293B" stroke="#38BDF8" strokeWidth="2" />
      </svg>
    );
  }

  // Sampai: nampan diletakkan, gamer senang, stik diangkat, konfeti kecil (loop 4 detik)
  return (
    <svg width="88" height="72" viewBox="0 0 110 90" fill="none" aria-hidden="true">
      {/* Konfeti kecil */}
      <motion.g
        animate={{ y: [6, -12, 8], opacity: [0, 1, 0], scale: [0.6, 1.15, 0.8] }}
        transition={loop4}
      >
        <circle cx="24" cy="22" r="3" fill="#FFD60A" />
        <rect x="44" y="14" width="5" height="5" rx="1" fill="#38BDF8" />
        <circle cx="72" cy="18" r="3" fill="#CFE8FF" />
        <rect x="86" y="28" width="5" height="5" rx="1" fill="#FFD60A" />
      </motion.g>
      {/* Gamer senang */}
      <motion.g
        style={{ transformOrigin: "36px 66px" }}
        animate={{ y: [0, -5, 0, -4, 0] }}
        transition={loop4}
      >
        <circle cx="36" cy="40" r="10" fill="#FFD60A" stroke="#0B0F17" strokeWidth="2.4" />
        <path d="M32 42C34 45 38 45 40 42" stroke="#0B0F17" strokeWidth="2" strokeLinecap="round" />
        <rect x="24" y="52" width="24" height="20" rx="6" fill="#38BDF8" stroke="#0B0F17" strokeWidth="2.4" />
      </motion.g>
      {/* Stik PS diangkat */}
      <motion.g
        style={{ transformOrigin: "54px 48px" }}
        animate={{ y: [2, -10, 2], rotate: [0, -14, 0] }}
        transition={loop4}
      >
        <rect x="46" y="42" width="18" height="10" rx="5" fill="#F8FAFC" stroke="#0B0F17" strokeWidth="2" />
        <circle cx="51" cy="47" r="1.5" fill="#0B0F17" />
        <circle cx="59" cy="47" r="1.5" fill="#38BDF8" />
      </motion.g>
      {/* Nampan diletakkan */}
      <rect x="68" y="60" width="30" height="5" rx="2" fill="#FFFFFF" stroke="#0B0F17" strokeWidth="1.8" />
      <path d="M73 60C73 50 93 50 93 60H73Z" fill="#FFD60A" stroke="#0B0F17" strokeWidth="2" />
    </svg>
  );
}
