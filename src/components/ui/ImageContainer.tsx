"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { revealImage } from "@/lib/motion";

type ImageContainerProps = {
  className?: string;
  /** Omit to size to the image. Pass an aspect class only for empty placeholders. */
  aspect?: string;
  children: React.ReactNode;
};

export function ImageContainer({
  className,
  aspect,
  children,
}: ImageContainerProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className={cn("relative w-full max-w-full bg-elevated", aspect, className)}>
      <motion.div
        className={cn("relative w-full", aspect ? "h-full" : "")}
        variants={revealImage}
        initial={reduceMotion ? false : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.35 }}
      >
        {children}
      </motion.div>
    </div>
  );
}
