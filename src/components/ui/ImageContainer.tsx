"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";
import { revealImage } from "@/lib/motion";

type ImageContainerProps = {
  className?: string;
  aspect?: string;
  children: React.ReactNode;
};

export function ImageContainer({
  className,
  aspect = "aspect-[4/5]",
  children,
}: ImageContainerProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div className={cn("relative w-full max-w-full overflow-hidden bg-elevated", aspect, className)}>
      <motion.div
        className="relative h-full w-full"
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
