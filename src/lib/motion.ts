import type { Transition, Variants } from "motion/react";
import { durations, easings } from "@/lib/tokens";

export const transitions = {
  fade: {
    duration: durations.base,
    ease: easings.out,
  } satisfies Transition,
  page: {
    duration: 0.32,
    ease: easings.emphasized,
  } satisfies Transition,
  hover: {
    duration: durations.fast,
    ease: easings.out,
  } satisfies Transition,
  cinematic: {
    duration: durations.cinematic,
    ease: easings.emphasized,
  } satisfies Transition,
} as const;

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: transitions.fade,
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: transitions.fade,
  },
};

export const revealImage: Variants = {
  hidden: { opacity: 0, scale: 1.06 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: durations.slow,
      ease: easings.out,
    },
  },
};

export const stagger = (delayChildren = 0.08, staggerChildren = 0.08): Variants => ({
  hidden: {},
  visible: {
    transition: {
      delayChildren,
      staggerChildren,
    },
  },
});

export const reducedMotionTransition: Transition = {
  duration: durations.instant,
  ease: "linear",
};
