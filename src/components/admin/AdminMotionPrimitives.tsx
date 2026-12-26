"use client";

import type { ReactNode } from "react";
import { AnimatePresence, motion, type HTMLMotionProps } from "motion/react";
import { adminJellyKeyframes, adminRowVariants, adminSpring } from "@/lib/admin/motion";
import { Kosi } from "@/components/ui/Kosi";

export function PressButton({
  className = "",
  children,
  ...props
}: HTMLMotionProps<"button">) {
  return (
    <motion.button
      whileTap={{ scale: 0.95, transition: adminSpring.press }}
      whileHover={{ y: -1, transition: adminSpring.pop }}
      className={`cursor-pointer outline-none ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export function ListRow({
  index = 0,
  className = "",
  children,
  onClick,
}: {
  index?: number;
  className?: string;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <motion.div
      custom={index}
      variants={adminRowVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      whileTap={onClick ? { scale: 0.99, transition: adminSpring.press } : undefined}
      onClick={onClick}
      className={`py-3.5 transition-colors ${onClick ? "cursor-pointer hover:bg-white/[0.02]" : ""} ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-[120] flex items-end justify-end bg-black/65 backdrop-blur-[2px] md:items-stretch"
        >
          <motion.div
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0 }}
            transition={adminSpring.sheet}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86dvh] w-full overflow-y-auto rounded-t-3xl bg-[#121722] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-2xl md:h-dvh md:max-h-dvh md:w-[420px] md:rounded-none md:border-l md:border-[#232A38] md:p-6"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15 md:hidden" />
            {title && (
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-white">{title}</h2>
                <PressButton
                  type="button"
                  onClick={onClose}
                  className="rounded-full bg-[#171E2C] px-3 py-1.5 text-xs font-bold text-[#8B93A3] hover:text-white"
                >
                  Tutup
                </PressButton>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Tabs<T extends string>({
  layoutId = "admin-tabs-underline",
  tabs,
  active,
  onChange,
}: {
  layoutId?: string;
  tabs: { key: T; label: string; count?: number }[];
  active: T;
  onChange: (key: T) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-6 border-b border-[#232A38]">
      {tabs.map((t) => {
        const isActive = active === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            className={`relative flex cursor-pointer items-center gap-2 pb-3 text-sm font-bold outline-none transition-colors ${
              isActive ? "text-white" : "text-[#8B93A3] hover:text-white"
            }`}
          >
            <motion.span
              key={isActive ? `${t.key}-on` : `${t.key}-off`}
              animate={isActive ? adminJellyKeyframes : { scaleX: 1, scaleY: 1 }}
            >
              {t.label}
            </motion.span>
            {typeof t.count === "number" && (
              <span className="font-mono text-xs text-[#8B93A3]">{t.count}</span>
            )}
            {isActive && (
              <motion.span
                layoutId={layoutId}
                transition={adminSpring.layout}
                className="absolute inset-x-0 bottom-0 h-0.5 bg-[#FFD60A]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Cover({
  src,
  alt,
  className = "",
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#171E2C] ${className}`}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#14283A]">
          <Kosi size={40} mood="happy" />
        </div>
      )}
    </div>
  );
}
