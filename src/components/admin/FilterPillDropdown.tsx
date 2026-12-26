"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export interface FilterPillOption<T extends string | number> {
  value: T;
  label: string;
}

export function FilterPillDropdown<T extends string | number>({
  label,
  value,
  defaultValue,
  options,
  onChange,
}: {
  label: string;
  value: T;
  defaultValue: T;
  options: FilterPillOption<T>[];
  onChange: (next: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);

  const isActive = value !== defaultValue;
  const currentOption = options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setFocusedIdx((i) => (i + 1) % options.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setFocusedIdx((i) => (i - 1 + options.length) % options.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        const opt = options[focusedIdx];
        if (opt) {
          onChange(opt.value);
          setOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, focusedIdx, options, onChange]);

  const toggleOpen = () => {
    if (!open) {
      const idx = Math.max(
        0,
        options.findIndex((o) => o.value === value)
      );
      setFocusedIdx(idx);
    }
    setOpen((v) => !v);
  };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleOpen}
        style={{
          height: "36px",
          padding: "0 14px",
          gap: "6px",
          lineHeight: 1,
          backgroundColor: isActive ? "rgba(56, 189, 248, 0.14)" : "#121722",
        }}
        className="inline-flex cursor-pointer items-center rounded-full border-0 text-[13px] font-semibold outline-none transition-[transform,background-color] duration-150 hover:bg-[#171E2C] active:scale-[0.96] focus-visible:ring-1 focus-visible:ring-[#38BDF8]"
      >
        <span className="text-[#8B93A3]">{label}</span>
        <span className={isActive ? "text-[#38BDF8]" : "text-white"}>
          {currentOption?.label}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke={isActive ? "#38BDF8" : "#8B93A3"}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0 transition-transform duration-150"
          style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {/* Desktop Dropdown Menu (6px below pill) */}
      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
            style={{ marginTop: "6px", backgroundColor: "#171E2C", borderRadius: "14px" }}
            className="absolute right-0 z-50 hidden min-w-[180px] origin-top-right overflow-hidden p-1.5 shadow-[0_14px_36px_-10px_rgba(0,0,0,0.75)] md:block"
          >
            {options.map((opt, idx) => {
              const selected = opt.value === value;
              const highlighted = idx === focusedIdx;
              return (
                <li key={String(opt.value)} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onMouseEnter={() => setFocusedIdx(idx)}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    style={{ height: "36px" }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 text-left text-[13px] font-semibold transition-colors ${
                      selected
                        ? "text-[#38BDF8]"
                        : highlighted
                          ? "bg-white/[0.06] text-white"
                          : "text-slate-200 hover:bg-white/[0.06]"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && (
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>

      {/* Mobile Bottom Sheet Menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[120] flex items-end bg-black/70 md:hidden"
          >
            <motion.div
              role="listbox"
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              style={{ backgroundColor: "#171E2C" }}
              className="w-full rounded-t-[20px] p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]"
            >
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/15" />
              <p className="mb-2 px-2 text-xs font-bold text-[#8B93A3]">{label}</p>
              <div className="space-y-0.5">
                {options.map((opt) => {
                  const selected = opt.value === value;
                  return (
                    <button
                      key={String(opt.value)}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`flex h-11 w-full cursor-pointer items-center justify-between rounded-xl px-3 text-left text-sm font-semibold ${
                        selected ? "bg-[#38BDF8]/15 text-[#38BDF8]" : "text-white"
                      }`}
                    >
                      <span>{opt.label}</span>
                      {selected && (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="#38BDF8"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M20 6 9 17l-5-5" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
