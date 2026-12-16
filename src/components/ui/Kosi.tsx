"use client";

import { useEffect, useState } from "react";

export type KosiMood = "happy" | "sleepy" | "excited" | "dazed";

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
  bg = "#FF8FB8",
  eyeColor = "#1D1A2F",
  className = "",
}: KosiProps) {
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 4000 + Math.random() * 3000;
      timeoutId = setTimeout(() => {
        if (document.visibilityState === "visible") {
          setBlink(true);
          setTimeout(() => setBlink(false), 140);
        }
        scheduleBlink();
      }, delay);
    };
    scheduleBlink();
    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={`Maskot Kosi (${mood})`}
    >
      {/* PS Controller Cable Tail */}
      <path
        d="M72 68C83 68 89 59 86 49C84 42 89 37 92 38"
        stroke="var(--border-ink)"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <rect
        x="85"
        y="30"
        width="9"
        height="10"
        rx="2"
        fill="var(--kuning)"
        stroke="var(--border-ink)"
        strokeWidth="2.5"
      />

      {/* Cushion Body */}
      <rect
        x="10"
        y="18"
        width="68"
        height="64"
        rx="28"
        fill={bg}
        stroke="var(--border-ink)"
        strokeWidth="3.5"
      />

      {/* Little Ears / Pillow Corners */}
      <circle
        cx="21"
        cy="22"
        r="8"
        fill={bg}
        stroke="var(--border-ink)"
        strokeWidth="3.5"
      />
      <circle
        cx="67"
        cy="22"
        r="8"
        fill={bg}
        stroke="var(--border-ink)"
        strokeWidth="3.5"
      />
      <rect x="13" y="20" width="62" height="58" rx="25" fill={bg} />

      {/* Cheeks */}
      <ellipse cx="26" cy="54" rx="5" ry="3" fill="#FF5A3C" opacity="0.45" />
      <ellipse cx="62" cy="54" rx="5" ry="3" fill="#FF5A3C" opacity="0.45" />

      {/* Eyes */}
      {blink || mood === "sleepy" ? (
        <>
          <path
            d="M27 46C30 49 34 49 37 46"
            stroke={eyeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M51 46C54 49 58 49 61 46"
            stroke={eyeColor}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        </>
      ) : mood === "dazed" ? (
        <>
          <circle cx="32" cy="45" r="5" fill={eyeColor} />
          <circle cx="56" cy="45" r="5" fill={eyeColor} />
          <circle cx="31" cy="43.5" r="1.8" fill="#FFF4DC" />
          <circle cx="55" cy="43.5" r="1.8" fill="#FFF4DC" />
        </>
      ) : (
        <>
          <ellipse cx="32" cy="45" rx="4.5" ry="5.5" fill={eyeColor} />
          <ellipse cx="56" cy="45" rx="4.5" ry="5.5" fill={eyeColor} />
          <circle cx="30.5" cy="43" r="1.6" fill="#FFF4DC" />
          <circle cx="54.5" cy="43" r="1.6" fill="#FFF4DC" />
        </>
      )}

      {/* Mouth */}
      {mood === "excited" ? (
        <path
          d="M38 54C40 61 48 61 50 54Z"
          fill="#FF5A3C"
          stroke={eyeColor}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      ) : mood === "dazed" ? (
        <circle cx="44" cy="56" r="3.5" stroke={eyeColor} strokeWidth="2.8" />
      ) : mood === "sleepy" ? (
        <line
          x1="40"
          y1="56"
          x2="48"
          y2="56"
          stroke={eyeColor}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M39 54C42 58 46 58 49 54"
          stroke={eyeColor}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
