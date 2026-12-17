"use client";

import { useEffect, useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

export type KosiMood = "happy" | "sleepy" | "excited" | "dazed";
type IdleAction =
  | "idle"
  | "blink"
  | "lookLeft"
  | "lookRight"
  | "yawn"
  | "laugh"
  | "sad"
  | "angry";

const IDLE_POOL: { action: IdleAction; duration: number }[] = [
  { action: "blink", duration: 190 },
  { action: "lookLeft", duration: 2800 },
  { action: "lookRight", duration: 2800 },
  { action: "yawn", duration: 3200 },
  { action: "laugh", duration: 3200 },
  { action: "sad", duration: 3400 },
  { action: "angry", duration: 3000 },
];

interface KosiProps {
  mood?: KosiMood;
  size?: number;
  bg?: string;
  eyeColor?: string;
  className?: string;
}

export function Kosi({
  mood = "happy",
  size = 64,
  bg = "#A78BFA",
  eyeColor = "#1D1A2F",
  className = "",
}: KosiProps) {
  const uid = useId().replace(/:/g, "");
  const reduceMotion = useReducedMotion();
  const [idleAction, setIdleAction] = useState<IdleAction>("idle");

  useEffect(() => {
    if (reduceMotion) return;
    let waitTimer: ReturnType<typeof setTimeout>;
    let resetTimer: ReturnType<typeof setTimeout>;

    const scheduleNext = () => {
      const delay = 4200 + Math.random() * 3800;
      waitTimer = setTimeout(() => {
        if (document.visibilityState === "visible") {
          const pick = IDLE_POOL[Math.floor(Math.random() * IDLE_POOL.length)];
          setIdleAction(pick.action);
          resetTimer = setTimeout(() => {
            setIdleAction("idle");
            scheduleNext();
          }, pick.duration);
        } else {
          scheduleNext();
        }
      }, delay);
    };

    scheduleNext();
    return () => {
      clearTimeout(waitTimer);
      clearTimeout(resetTimer);
    };
  }, [reduceMotion]);

  const bgGradId = `kosi-bg-${uid}`;
  const bodyGradId = `kosi-body-${uid}`;
  const glossGradId = `kosi-gloss-${uid}`;
  const headsetGradId = `kosi-headset-${uid}`;
  const clipId = `kosi-clip-${uid}`;

  const effectiveMood: IdleAction =
    mood !== "happy"
      ? idleAction === "blink"
        ? "blink"
        : mood === "sleepy"
          ? "blink"
          : idleAction
      : idleAction;

  const lookOffset =
    effectiveMood === "lookLeft" ? -3.2 : effectiveMood === "lookRight" ? 3.2 : 0;
  const headTilt =
    effectiveMood === "lookLeft"
      ? -4.5
      : effectiveMood === "lookRight"
        ? 4.5
        : effectiveMood === "sad"
          ? -3
          : effectiveMood === "angry"
            ? 2.5
            : 0;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`Maskot Kosi (${mood})`}
      whileHover={reduceMotion ? undefined : { scale: 1.08, rotate: -3 }}
      whileTap={reduceMotion ? undefined : { scale: 0.93 }}
      transition={{ type: "spring", stiffness: 320, damping: 16 }}
    >
      <defs>
        <linearGradient
          id={bgGradId}
          x1="10"
          y1="6"
          x2="86"
          y2="90"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="52%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <radialGradient id={bodyGradId} cx="42%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="72%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor={bg === "#FF8FB8" ? "#E2E8F0" : bg} />
        </radialGradient>
        <linearGradient
          id={headsetGradId}
          x1="20"
          y1="20"
          x2="76"
          y2="72"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient
          id={glossGradId}
          x1="20"
          y1="8"
          x2="50"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="4" y="4" width="88" height="88" rx="24" />
        </clipPath>
      </defs>

      {/* Glossy Blue-Indigo Squircle Base */}
      <rect
        x="4"
        y="4"
        width="88"
        height="88"
        rx="24"
        fill={`url(#${bgGradId})`}
        stroke="rgba(255,255,255,0.24)"
        strokeWidth="1.5"
      />

      {/* Top Glass Specular */}
      <path
        d="M14 14C26 8 64 8 82 14C70 22 28 22 14 14Z"
        fill={`url(#${glossGradId})`}
      />

      <g clipPath={`url(#${clipId})`}>
        {/* Layer 1: Continuous Smooth Jelly Squish (never interrupted) */}
        <motion.g
          style={{ transformOrigin: "48px 92px" }}
          animate={
            reduceMotion
              ? undefined
              : {
                  scaleY: [1, 1.055, 0.965, 1.02, 1],
                  scaleX: [1, 0.96, 1.04, 0.985, 1],
                  y: [0, -1.5, 0.8, -0.5, 0],
                }
          }
          transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Layer 2: Soft Spring Tilt & Reaction */}
          <motion.g
            style={{ transformOrigin: "48px 88px" }}
            animate={
              reduceMotion
                ? undefined
                : {
                    rotate: headTilt,
                    y: effectiveMood === "laugh" ? -2.2 : effectiveMood === "yawn" ? -1.4 : 0,
                    scaleY: effectiveMood === "yawn" ? 1.04 : 1,
                  }
            }
            transition={{ type: "spring", stiffness: 110, damping: 14, mass: 0.9 }}
          >
            {/* Gaming Headset Band & Earcups */}
            <path
              d="M21 66V54C21 37 33 26 48 26C63 26 75 37 75 54V66"
              stroke={`url(#${headsetGradId})`}
              strokeWidth="7"
              strokeLinecap="round"
            />
            <rect
              x="14"
              y="53"
              width="12"
              height="22"
              rx="6"
              fill={`url(#${headsetGradId})`}
            />
            <rect
              x="70"
              y="53"
              width="12"
              height="22"
              rx="6"
              fill={`url(#${headsetGradId})`}
            />
            <rect x="17" y="59" width="4" height="10" rx="2" fill="#38BDF8" />
            <rect x="75" y="59" width="4" height="10" rx="2" fill="#38BDF8" />

            {/* Clean Rounded Character Head/Body Dome */}
            <path
              d="M18 94C18 57 30 34 48 34C66 34 78 57 78 94Z"
              fill={`url(#${bodyGradId})`}
            />

            {/* Cute Little Cat/Gamer Tufts */}
            <path d="M27 45L25 32L37 39Z" fill={`url(#${bodyGradId})`} />
            <path d="M69 45L71 32L59 39Z" fill={`url(#${bodyGradId})`} />

            {/* Soft Rosy Cheeks */}
            <ellipse
              cx="30"
              cy="70"
              rx="5.5"
              ry="3"
              fill={effectiveMood === "angry" ? "#EF4444" : "#FF6B8B"}
              opacity={effectiveMood === "laugh" ? 0.68 : 0.4}
            />
            <ellipse
              cx="66"
              cy="70"
              rx="5.5"
              ry="3"
              fill={effectiveMood === "angry" ? "#EF4444" : "#FF6B8B"}
              opacity={effectiveMood === "laugh" ? 0.68 : 0.4}
            />

            {/* Expressive Eyes & Eyebrows (Smooth Spring Glance) */}
            <motion.g
              animate={reduceMotion ? undefined : { x: lookOffset }}
              transition={{ type: "spring", stiffness: 130, damping: 16 }}
            >
              {effectiveMood === "laugh" ? (
                <>
                  <path
                    d="M32 62C35 57.5 40 57.5 43 62"
                    stroke={eyeColor}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M53 62C56 57.5 61 57.5 64 62"
                    stroke={eyeColor}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </>
              ) : effectiveMood === "blink" ||
                effectiveMood === "yawn" ||
                mood === "sleepy" ? (
                <>
                  <path
                    d="M32 61C35 64.5 40 64.5 43 61"
                    stroke={eyeColor}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M53 61C56 64.5 61 64.5 64 61"
                    stroke={eyeColor}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </>
              ) : effectiveMood === "sad" ? (
                <>
                  <ellipse cx="37.5" cy="61" rx="4.4" ry="5" fill={eyeColor} />
                  <ellipse cx="58.5" cy="61" rx="4.4" ry="5" fill={eyeColor} />
                  <circle cx="36" cy="59" r="1.8" fill="#FFFFFF" />
                  <circle cx="57" cy="59" r="1.8" fill="#FFFFFF" />
                  <path
                    d="M32 53L42 50"
                    stroke={eyeColor}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M64 53L54 50"
                    stroke={eyeColor}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </>
              ) : effectiveMood === "angry" ? (
                <>
                  <ellipse cx="37.5" cy="61" rx="4.5" ry="5" fill={eyeColor} />
                  <ellipse cx="58.5" cy="61" rx="4.5" ry="5" fill={eyeColor} />
                  <circle cx="36.2" cy="59.2" r="1.6" fill="#FFFFFF" />
                  <circle cx="57.2" cy="59.2" r="1.6" fill="#FFFFFF" />
                  <path
                    d="M32 51L43 55"
                    stroke={eyeColor}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M64 51L53 55"
                    stroke={eyeColor}
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </>
              ) : mood === "dazed" ? (
                <>
                  <circle cx="37.5" cy="60" r="5" fill={eyeColor} />
                  <circle cx="58.5" cy="60" r="5" fill={eyeColor} />
                  <circle cx="36" cy="58" r="1.8" fill="#FFFFFF" />
                  <circle cx="57" cy="58" r="1.8" fill="#FFFFFF" />
                </>
              ) : (
                <>
                  <ellipse cx="37.5" cy="60" rx="4.5" ry="5.8" fill={eyeColor} />
                  <ellipse cx="58.5" cy="60" rx="4.5" ry="5.8" fill={eyeColor} />
                  <circle cx="36" cy="57.6" r="1.8" fill="#FFFFFF" />
                  <circle cx="57" cy="57.6" r="1.8" fill="#FFFFFF" />
                </>
              )}
            </motion.g>

            {/* Expressive Mouth */}
            {effectiveMood === "yawn" ? (
              <ellipse
                cx="48"
                cy="71"
                rx="4.2"
                ry="5.2"
                fill="#FF5A3C"
                stroke={eyeColor}
                strokeWidth="2.2"
              />
            ) : effectiveMood === "laugh" || mood === "excited" ? (
              <path
                d="M42.5 68.5C44.5 75.5 51.5 75.5 53.5 68.5Z"
                fill="#FF5A3C"
                stroke={eyeColor}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            ) : effectiveMood === "sad" ? (
              <path
                d="M43 72C45.5 69 50.5 69 53 72"
                stroke={eyeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            ) : effectiveMood === "angry" ? (
              <path
                d="M43 71.5L46 69.5L48 71.5L50 69.5L53 71.5"
                stroke={eyeColor}
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : mood === "dazed" ? (
              <circle cx="48" cy="70" r="3" stroke={eyeColor} strokeWidth="2.4" />
            ) : mood === "sleepy" ? (
              <line
                x1="44"
                y1="70"
                x2="52"
                y2="70"
                stroke={eyeColor}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M43.5 69C46 72.5 50 72.5 52.5 69"
                stroke={eyeColor}
                strokeWidth="2.6"
                strokeLinecap="round"
              />
            )}
          </motion.g>
        </motion.g>
      </g>

      {/* Subtle Gaming Sparkles */}
      {!reduceMotion && (
        <>
          <motion.circle
            cx="21"
            cy="22"
            r="2"
            fill="#E0F2FE"
            animate={{
              y: [0, -6, -10],
              opacity: [0, 0.9, 0],
              scale: [0.6, 1, 0.5],
            }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeOut" }}
          />
          <motion.circle
            cx="75"
            cy="24"
            r="1.7"
            fill="#E0F2FE"
            animate={{
              y: [0, -5, -9],
              opacity: [0, 0.85, 0],
              scale: [0.6, 1, 0.5],
            }}
            transition={{
              duration: 3.2,
              delay: 1.6,
              repeat: Infinity,
              ease: "easeOut",
            }}
          />
        </>
      )}
    </motion.svg>
  );
}
