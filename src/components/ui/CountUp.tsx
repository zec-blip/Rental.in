"use client";

import { animate, cubicBezier, useInView } from "motion/react";
import type { CSSProperties } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

const CELL = 1.2;
const STAGGER = 0.07;
const UNITS: ReadonlyArray<readonly [number, string]> = [
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

const SLOT_STYLE: CSSProperties = {
  display: "inline-block",
  height: `${CELL}em`,
  lineHeight: `${CELL}em`,
  overflow: "hidden",
  verticalAlign: "bottom",
};

const SR_ONLY: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const makeSpring = (overshoot: number) => {
  const log = Math.log(Math.min(0.5, Math.max(0.001, overshoot)));
  const zeta = -log / Math.sqrt(Math.PI * Math.PI + log * log);
  const damped = Math.PI / 0.52;
  const natural = damped / Math.sqrt(1 - zeta * zeta);
  const raw = (t: number) =>
    1 -
    Math.exp(-zeta * natural * t) *
      (Math.cos(damped * t) + ((zeta * natural) / damped) * Math.sin(damped * t));
  const end = raw(1);
  return (t: number) => (t >= 1 ? 1 : raw(t) / end);
};

const EASINGS = {
  linear: (t: number) => t,
  easeOut: cubicBezier(0.22, 1, 0.36, 1),
  expo: cubicBezier(0.16, 1, 0.3, 1),
  spring: makeSpring(0.08),
} as const;

const getDecimalPlaces = (num: number): number => {
  const str = num.toString();
  if (str.includes(".")) {
    const decimals = str.split(".")[1];
    if (parseInt(decimals, 10) !== 0) {
      return decimals.length;
    }
  }
  return 0;
};

export interface CountUpProps {
  to: number;
  from?: number;
  mode?: "count" | "roll";
  easing?: "easeOut" | "linear" | "expo" | "spring";
  format?: "standard" | "compact";
  decimals?: number;
  direction?: "up" | "down";
  trigger?: "view" | "load";
  replayOnHover?: boolean;
  delay?: number;
  duration?: number;
  className?: string;
  style?: CSSProperties;
  startWhen?: boolean;
  separator?: string;
  prefix?: string;
  suffix?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

export default function CountUp({
  to,
  from = 0,
  mode = "count",
  easing = "easeOut",
  format = "standard",
  decimals,
  direction = "up",
  trigger = "view",
  replayOnHover = false,
  delay = 0,
  duration = 2,
  className = "",
  style,
  startWhen = true,
  separator = "",
  prefix = "",
  suffix = "",
  onStart,
  onEnd,
}: CountUpProps) {
  const containerRef = useRef<HTMLSpanElement | null>(null);
  const displayRef = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(containerRef, { once: true, margin: "0px" });
  const [replayTick, setReplayTick] = useState(0);
  const isAnimatingRef = useRef(false);

  const resolvedDecimals = useMemo(() => {
    if (typeof decimals === "number") return Math.max(0, decimals);
    return Math.max(getDecimalPlaces(from), getDecimalPlaces(to));
  }, [decimals, from, to]);

  const startValue = direction === "down" ? to : from;
  const endValue = direction === "down" ? from : to;

  const formatValue = useCallback(
    (rawValue: number): string => {
      const sign = rawValue < 0 ? "-" : "";
      const absVal = Math.abs(rawValue);

      if (format === "compact") {
        for (const [threshold, unit] of UNITS) {
          if (absVal >= threshold) {
            const scaled = absVal / threshold;
            const dec = typeof decimals === "number" ? decimals : 1;
            return `${prefix}${sign}${scaled.toFixed(dec)}${unit}${suffix}`;
          }
        }
      }

      const formattedNum = new Intl.NumberFormat("en-US", {
        minimumFractionDigits: resolvedDecimals,
        maximumFractionDigits: resolvedDecimals,
        useGrouping: Boolean(separator),
      }).format(absVal);

      const withCustomSeparator = separator
        ? formattedNum.replace(/,/g, separator)
        : formattedNum;

      return `${prefix}${sign}${withCustomSeparator}${suffix}`;
    },
    [decimals, format, prefix, resolvedDecimals, separator, suffix]
  );

  const easeFn = EASINGS[easing] ?? EASINGS.easeOut;

  const shouldStart = startWhen && (trigger === "load" || isInView);

  // Count mode animation
  useEffect(() => {
    if (mode !== "count") return;
    if (displayRef.current && !shouldStart) {
      displayRef.current.textContent = formatValue(startValue);
    }
    if (!shouldStart) return;

    let controls: ReturnType<typeof animate> | undefined;
    const timeoutId = window.setTimeout(() => {
      isAnimatingRef.current = true;
      onStart?.();
      controls = animate(0, 1, {
        duration,
        ease: easeFn,
        onUpdate: (progress) => {
          const current = startValue + (endValue - startValue) * progress;
          if (displayRef.current) {
            displayRef.current.textContent = formatValue(current);
          }
        },
        onComplete: () => {
          if (displayRef.current) {
            displayRef.current.textContent = formatValue(endValue);
          }
          isAnimatingRef.current = false;
          onEnd?.();
        },
      });
    }, Math.max(0, delay) * 1000);

    return () => {
      window.clearTimeout(timeoutId);
      controls?.stop();
      isAnimatingRef.current = false;
    };
  }, [
    delay,
    duration,
    easeFn,
    endValue,
    formatValue,
    mode,
    onEnd,
    onStart,
    replayTick,
    shouldStart,
    startValue,
  ]);

  // Roll mode support
  const finalString = useMemo(() => formatValue(endValue), [endValue, formatValue]);
  const digitChars = useMemo(() => finalString.split(""), [finalString]);
  const digitColumnRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    if (mode !== "roll") return;
    if (!shouldStart) return;

    const totalDigits = digitChars.filter((ch) => /\d/.test(ch)).length;
    let controls: ReturnType<typeof animate> | undefined;

    const timeoutId = window.setTimeout(() => {
      isAnimatingRef.current = true;
      onStart?.();
      controls = animate(0, 1, {
        duration,
        ease: easeFn,
        onUpdate: (progress) => {
          let digitOrder = 0;
          digitChars.forEach((ch, idx) => {
            if (!/\d/.test(ch)) return;
            const col = digitColumnRefs.current[idx];
            if (!col) return;
            const targetDigit = parseInt(ch, 10);
            const staggerOffset =
              totalDigits > 1 ? (digitOrder / (totalDigits - 1)) * STAGGER : 0;
            const localP = clamp01(
              (progress - staggerOffset) / Math.max(0.01, 1 - staggerOffset)
            );
            const spins = 1 + (digitOrder % 2);
            const totalSteps = spins * 10 + targetDigit;
            const currentStep = totalSteps * localP;
            const blurPx = localP > 0.05 && localP < 0.9 ? 1.2 : 0;
            col.style.transform = `translate3d(0, -${currentStep * CELL}em, 0)`;
            col.style.filter = blurPx > 0 ? `blur(${blurPx}px)` : "none";
            digitOrder += 1;
          });
        },
        onComplete: () => {
          digitChars.forEach((ch, idx) => {
            if (!/\d/.test(ch)) return;
            const col = digitColumnRefs.current[idx];
            if (!col) return;
            const targetDigit = parseInt(ch, 10);
            col.style.transform = `translate3d(0, -${targetDigit * CELL}em, 0)`;
            col.style.filter = "none";
          });
          isAnimatingRef.current = false;
          onEnd?.();
        },
      });
    }, Math.max(0, delay) * 1000);

    return () => {
      window.clearTimeout(timeoutId);
      controls?.stop();
      isAnimatingRef.current = false;
    };
  }, [
    delay,
    digitChars,
    duration,
    easeFn,
    mode,
    onEnd,
    onStart,
    replayTick,
    shouldStart,
  ]);

  const handleMouseEnter = () => {
    if (!replayOnHover || !shouldStart || isAnimatingRef.current) return;
    setReplayTick((t) => t + 1);
  };

  return (
    <span
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      className={className}
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        fontVariantNumeric: "tabular-nums",
        ...style,
      }}
    >
      <span style={SR_ONLY}>{finalString}</span>
      {mode === "count" ? (
        <span ref={displayRef} aria-hidden="true">
          {formatValue(startValue)}
        </span>
      ) : (
        <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "baseline" }}>
          {digitChars.map((ch, idx) => {
            if (!/\d/.test(ch)) {
              return <span key={`${idx}-${ch}`}>{ch}</span>;
            }
            const strip = Array.from({ length: 30 }, (_, n) => n % 10);
            return (
              <span key={`${idx}-digit`} style={SLOT_STYLE}>
                <span
                  ref={(el) => {
                    digitColumnRefs.current[idx] = el;
                  }}
                  style={{
                    display: "inline-flex",
                    flexDirection: "column",
                    willChange: "transform",
                  }}
                >
                  {strip.map((d, rowIdx) => (
                    <span
                      key={rowIdx}
                      style={{ height: `${CELL}em`, lineHeight: `${CELL}em` }}
                    >
                      {d}
                    </span>
                  ))}
                </span>
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}
