"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

const ease = [0.22, 1, 0.36, 1] as const;

export type PortraitVariant = "hero" | "editorial" | "preview";

const variantMap: Record<
  PortraitVariant,
  {
    aspect: string;
    sizes: string;
    position: string;
    priority: boolean;
  }
> = {
  hero: {
    aspect: "aspect-[4/5] sm:aspect-[3/4]",
    sizes: "(max-width: 640px) 92vw, (max-width: 1024px) 70vw, 440px",
    position: "object-[center_18%] sm:object-[center_12%]",
    priority: true,
  },
  editorial: {
    aspect: "aspect-[4/5] sm:aspect-[3/4]",
    sizes: "(max-width: 1024px) 90vw, 420px",
    position: "object-[center_16%]",
    priority: false,
  },
  preview: {
    aspect: "aspect-square sm:aspect-[4/5]",
    sizes: "(max-width: 640px) 40vw, 180px",
    position: "object-[center_12%]",
    priority: false,
  },
};

type OwnerPortraitProps = {
  src: string;
  alt: string;
  variant?: PortraitVariant;
  play?: boolean;
  priority?: boolean;
  className?: string;
};

export function OwnerPortrait({
  src,
  alt,
  variant = "editorial",
  play,
  priority,
  className,
}: OwnerPortraitProps) {
  const reduceMotion = useReducedMotion();
  const spec = variantMap[variant];
  const autoPlay = play === undefined;
  const shown = reduceMotion || play === true || autoPlay;
  const eager = priority ?? spec.priority;

  return (
    <motion.div
      className={cn("relative w-full max-w-full", className)}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.97 }}
      animate={!autoPlay ? (shown ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.97 }) : undefined}
      whileInView={autoPlay && !reduceMotion ? { opacity: 1, scale: 1 } : undefined}
      viewport={autoPlay ? { once: true, amount: 0.35 } : undefined}
      transition={{ duration: 0.85, ease }}
    >
      {variant !== "preview" ? (
        <>
          <div
            className="pointer-events-none absolute -left-5 top-8 hidden h-[calc(100%-2.5rem)] w-full border border-maroon/40 sm:block"
            aria-hidden
          />
          <motion.span
            className="pointer-events-none absolute -right-1 bottom-12 hidden h-16 w-px origin-bottom bg-gold/80 sm:block"
            aria-hidden
            initial={reduceMotion ? false : { scaleY: 0, opacity: 0 }}
            animate={!autoPlay && shown ? { scaleY: 1, opacity: 1 } : undefined}
            whileInView={autoPlay && !reduceMotion ? { scaleY: 1, opacity: 1 } : undefined}
            viewport={autoPlay ? { once: true } : undefined}
            transition={{ duration: 0.7, delay: 0.28, ease }}
          />
        </>
      ) : null}

      <div
        className={cn(
          "relative overflow-hidden bg-graphite shadow-[0_24px_48px_-28px_rgb(13_11_14_/_0.9)]",
          "ring-1 ring-white/[0.06]",
          spec.aspect,
        )}
      >
        <motion.div
          className="absolute inset-0"
          initial={reduceMotion ? false : { clipPath: "inset(12% 0 0 0)" }}
          animate={!autoPlay && shown ? { clipPath: "inset(0% 0 0 0)" } : undefined}
          whileInView={autoPlay && !reduceMotion ? { clipPath: "inset(0% 0 0 0)" } : undefined}
          viewport={autoPlay ? { once: true, amount: 0.4 } : undefined}
          transition={{ duration: 0.9, ease }}
        >
          <Image
            src={src}
            alt={alt}
            fill
            priority={eager}
            quality={92}
            sizes={spec.sizes}
            className={cn("object-cover", spec.position)}
          />
        </motion.div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/45 via-transparent to-maroon/10" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold/45 to-transparent" />
      </div>
    </motion.div>
  );
}
