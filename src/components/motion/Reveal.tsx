"use client";

import { motion, useReducedMotion } from "motion/react";
import { fadeUp, reducedMotionTransition, transitions } from "@/lib/motion";
import { cn } from "@/lib/cn";

type RevealProps = {
  className?: string;
  delay?: number;
  duration?: number;
  children: React.ReactNode;
};

export function Reveal({ className, delay = 0, duration, children }: RevealProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className={cn("overflow-visible", className)}
      variants={fadeUp}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount: 0.16, margin: "0px 0px -8% 0px" }}
      transition={
        reduceMotion
          ? reducedMotionTransition
          : { ...transitions.fade, delay, duration: duration ?? transitions.fade.duration }
      }
    >
      {children}
    </motion.div>
  );
}
