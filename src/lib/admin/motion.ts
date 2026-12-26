import type { Transition, Variants } from "motion/react";

/**
 * Single source of truth for Admin Panel motion primitives.
 * Uses transform & opacity only to stay silky 60fps.
 */

export const adminSpring = {
  press: { type: "spring" as const, stiffness: 500, damping: 22 },
  pop: { type: "spring" as const, stiffness: 420, damping: 20 },
  sheet: { type: "spring" as const, stiffness: 320, damping: 30 },
  layout: { type: "spring" as const, stiffness: 380, damping: 32 },
} satisfies Record<string, Transition>;

export const adminPress = {
  whileTap: { scale: 0.95, transition: adminSpring.press },
};

export const adminHoverLift = {
  whileHover: { y: -2, scale: 1.02, transition: adminSpring.pop },
  whileTap: { scale: 0.95, transition: adminSpring.press },
};

export const adminJellyKeyframes = {
  scaleX: [1, 1.12, 0.95, 1.03, 1],
  scaleY: [1, 0.9, 1.05, 0.98, 1],
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
};

export const adminShakeKeyframes = {
  x: [0, -6, 6, -4, 4, 0],
  transition: { duration: 0.32 },
};

export const adminPageVariants: Variants = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  },
  exit: {
    opacity: 0,
    y: -6,
    transition: { duration: 0.14 },
  },
};

export const adminRowVariants: Variants = {
  initial: { opacity: 0, y: 6 },
  animate: (index: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: Math.min(index, 7) * 0.03,
      duration: 0.2,
      ease: [0.22, 1, 0.36, 1],
    },
  }),
  exit: {
    opacity: 0,
    scale: 0.96,
    transition: { duration: 0.15 },
  },
};

// iOS HIG mobile motion presets (Section F)
export const press = {
  whileTap: { scale: 0.94 },
  transition: { type: "spring" as const, stiffness: 500, damping: 20 },
};

export const jelly = {
  scaleX: [1, 1.15, 0.93, 1.04, 1],
  scaleY: [1, 0.87, 1.07, 0.97, 1],
  transition: { duration: 0.5 },
};

export const sheet = {
  type: "spring" as const,
  stiffness: 320,
  damping: 32,
};

export const slide = {
  type: "spring" as const,
  stiffness: 380,
  damping: 32,
};

// Notification panel Framer Motion presets
export const snappy = {
  type: "spring" as const,
  duration: 0.3,
  bounce: 0.15,
};

export const smooth = {
  type: "spring" as const,
  duration: 0.45,
  bounce: 0,
};

export const bouncy = {
  type: "spring" as const,
  duration: 0.5,
  bounce: 0.25,
};
