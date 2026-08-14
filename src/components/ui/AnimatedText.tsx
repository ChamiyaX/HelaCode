"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

type AnimatedTextProps = {
  text: string;
  as?: "h1" | "h2" | "p";
  className?: string;
  play?: boolean;
};

export function AnimatedText({
  text,
  as = "p",
  className,
  play = true,
}: AnimatedTextProps) {
  const reduceMotion = useReducedMotion();
  const words = text.split(" ");

  if (reduceMotion) {
    const Tag = as;
    return <Tag className={className}>{text}</Tag>;
  }

  const Tag = motion[as];

  return (
    <Tag className={cn("flex flex-wrap items-baseline gap-x-[0.32em] overflow-visible", className)} aria-label={text}>
      {words.map((word, index) => (
        <motion.span
          key={`${word}-${index}`}
          className="inline-block overflow-visible pb-[0.18em]"
          initial={{ opacity: 0, y: 14 }}
          animate={play ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{
            duration: 0.55,
            delay: play ? index * 0.05 : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {word}
        </motion.span>
      ))}
    </Tag>
  );
}
