"use client";

import { useEffect, useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

type FoodIdleAction =
  | "idle"
  | "blink"
  | "lookLeft"
  | "lookRight"
  | "yawn"
  | "laugh"
  | "sad"
  | "angry";

const FOOD_IDLE_POOL: { action: FoodIdleAction; duration: number }[] = [
  { action: "blink", duration: 190 },
  { action: "lookLeft", duration: 2800 },
  { action: "lookRight", duration: 2800 },
  { action: "yawn", duration: 3200 },
  { action: "laugh", duration: 3200 },
  { action: "sad", duration: 3400 },
  { action: "angry", duration: 3000 },
];

interface TalFoodMascotProps {
  size?: number;
  className?: string;
}

export function TalFoodMascot({
  size = 28,
  className = "",
}: TalFoodMascotProps) {
  const uid = useId().replace(/:/g, "");
  const reduceMotion = useReducedMotion();
  const [idleAction, setIdleAction] = useState<FoodIdleAction>("idle");

  useEffect(() => {
    if (reduceMotion) return;
    let waitTimer: ReturnType<typeof setTimeout>;
    let resetTimer: ReturnType<typeof setTimeout>;

    const scheduleNext = () => {
      const delay = 4400 + Math.random() * 4000;
      waitTimer = setTimeout(() => {
        if (document.visibilityState === "visible") {
          const pick =
            FOOD_IDLE_POOL[Math.floor(Math.random() * FOOD_IDLE_POOL.length)];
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

  const bgGradId = `talfood-bg-${uid}`;
  const bodyGradId = `talfood-body-${uid}`;
  const hatGradId = `talfood-hat-${uid}`;
  const glossGradId = `talfood-gloss-${uid}`;

  const lookOffset =
    idleAction === "lookLeft" ? -3 : idleAction === "lookRight" ? 3 : 0;
  const bodyTilt =
    idleAction === "lookLeft"
      ? -4
      : idleAction === "lookRight"
        ? 4
        : idleAction === "sad"
          ? -3
          : 0;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Maskot Tal.Food"
      whileHover={reduceMotion ? undefined : { scale: 1.08, rotate: 3 }}
      transition={{ type: "spring", stiffness: 320, damping: 16 }}
    >
      <defs>
        <linearGradient id={bgGradId} x1="10" y1="6" x2="86" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF7A2F" />
          <stop offset="55%" stopColor="#FF521B" />
          <stop offset="100%" stopColor="#D9380A" />
        </linearGradient>
        <radialGradient id={bodyGradId} cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFE55C" />
          <stop offset="65%" stopColor="#FFC815" />
          <stop offset="100%" stopColor="#F59E0B" />
        </radialGradient>
        <linearGradient id={hatGradId} x1="48" y1="12" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="80%" stopColor="#F1F5F9" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id={glossGradId} x1="20" y1="8" x2="50" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <clipPath id={`clip-${uid}`}>
        <rect x="4" y="4" width="88" height="88" rx="24" />
      </clipPath>

      {/* Glossy Orange Squircle Base */}
      <rect
        x="4"
        y="4"
        width="88"
        height="88"
        rx="24"
        fill={`url(#${bgGradId})`}
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="1.5"
      />

      {/* Top Glass Specular */}
      <path
        d="M14 14C26 8 64 8 82 14C70 22 28 22 14 14Z"
        fill={`url(#${glossGradId})`}
      />

      <g clipPath={`url(#clip-${uid})`}>
        {/* Layer 1: Continuous Smooth Jelly Squish */}
        <motion.g
          style={{ transformOrigin: "48px 92px" }}
          animate={
            reduceMotion
              ? undefined
              : {
                  scaleY: [1, 1.055, 0.965, 1.02, 1],
                  scaleX: [1, 0.96, 1.04, 0.985, 1],
                }
          }
          transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
        >
          {/* Layer 2: Soft Spring Tilt & Expression Lift */}
          <motion.g
            style={{ transformOrigin: "48px 90px" }}
            animate={
              reduceMotion
                ? undefined
                : {
                    rotate: bodyTilt,
                    y: idleAction === "laugh" ? -2 : idleAction === "yawn" ? -1.2 : 0,
                  }
            }
            transition={{ type: "spring", stiffness: 110, damping: 14, mass: 0.9 }}
          >
            <path
              d="M14 94C14 66 28 48 48 48C68 48 82 66 82 94Z"
              fill={`url(#${bodyGradId})`}
            />

            {/* Rosy Cheeks */}
            <ellipse
              cx="29"
              cy="76"
              rx="5.5"
              ry="3"
              fill={idleAction === "angry" ? "#EF4444" : "#FF5A3C"}
              opacity={idleAction === "laugh" ? 0.65 : 0.45}
            />
            <ellipse
              cx="67"
              cy="76"
              rx="5.5"
              ry="3"
              fill={idleAction === "angry" ? "#EF4444" : "#FF5A3C"}
              opacity={idleAction === "laugh" ? 0.65 : 0.45}
            />

            {/* Expressive Eyes (Smooth Spring Glance) */}
            <motion.g
              animate={reduceMotion ? undefined : { x: lookOffset }}
              transition={{ type: "spring", stiffness: 130, damping: 16 }}
            >
              {idleAction === "laugh" ? (
                <>
                  <path
                    d="M31 71C34 67.5 39 67.5 42 71"
                    stroke="#1D1A2F"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M54 71C57 67.5 62 67.5 65 71"
                    stroke="#1D1A2F"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </>
              ) : idleAction === "sad" ? (
                <>
                  <path
                    d="M31 71C34 68.5 39 68.5 42 71"
                    stroke="#1D1A2F"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M54 71C57 68.5 62 68.5 65 71"
                    stroke="#1D1A2F"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M31 64L40 62"
                    stroke="#1D1A2F"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M65 64L56 62"
                    stroke="#1D1A2F"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                </>
              ) : idleAction === "angry" ? (
                <>
                  <circle cx="36.5" cy="70" r="3.6" fill="#1D1A2F" />
                  <circle cx="59.5" cy="70" r="3.6" fill="#1D1A2F" />
                  <path
                    d="M31 62L42 66"
                    stroke="#1D1A2F"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <path
                    d="M65 62L54 66"
                    stroke="#1D1A2F"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </>
              ) : (
                <>
                  <path
                    d="M31 69C34 72.5 39 72.5 42 69"
                    stroke="#1D1A2F"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M54 69C57 72.5 62 72.5 65 69"
                    stroke="#1D1A2F"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </>
              )}
            </motion.g>

            {/* Mouth for yawn/laugh/sad */}
            {idleAction === "yawn" && (
              <ellipse
                cx="48"
                cy="79"
                rx="3.8"
                ry="4.8"
                fill="#FF5A3C"
                stroke="#1D1A2F"
                strokeWidth="2"
              />
            )}
            {idleAction === "laugh" && (
              <path
                d="M43 77C45 83 51 83 53 77Z"
                fill="#FF5A3C"
                stroke="#1D1A2F"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            )}
            {idleAction === "sad" && (
              <path
                d="M44 80C46 77.5 50 77.5 52 80"
                stroke="#1D1A2F"
                strokeWidth="2.3"
                strokeLinecap="round"
              />
            )}
          </motion.g>
        </motion.g>

        {/* Fluffy Chef Hat with Gentle Jelly Bob & Tilt */}
        <motion.g
          style={{ transformOrigin: "48px 46px" }}
          animate={
            reduceMotion
              ? undefined
              : {
                  y: [0, -2.2, 0.6, 0],
                  rotate: [-2.5, 2.5, -2.5],
                }
          }
          transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
        >
          <path
            d="M27 48C19 46 16 36 22 29C25 24 31 24 34 25C37 16 59 16 62 25C65 24 71 24 74 29C80 36 77 46 69 48L67 55C55 57 41 57 29 55Z"
            fill={`url(#${hatGradId})`}
          />
          <path
            d="M31 51C42 53 54 53 65 51"
            stroke="#CBD5E1"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </motion.g>
      </g>

      {/* Subtle Rising Steam Sparkles */}
      {!reduceMotion && (
        <>
          <motion.circle
            cx="22"
            cy="20"
            r="2"
            fill="#FFFBEB"
            animate={{ y: [0, -7, -11], opacity: [0, 0.85, 0], scale: [0.6, 1, 0.5] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: "easeOut" }}
          />
          <motion.circle
            cx="76"
            cy="22"
            r="1.8"
            fill="#FFFBEB"
            animate={{ y: [0, -6, -10], opacity: [0, 0.8, 0], scale: [0.6, 1, 0.5] }}
            transition={{ duration: 3.2, delay: 1.6, repeat: Infinity, ease: "easeOut" }}
          />
        </>
      )}
    </motion.svg>
  );
}
