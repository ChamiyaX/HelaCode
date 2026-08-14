"use client";

import { useReducedMotion } from "motion/react";
import { motion } from "motion/react";
import type { PublicWhatsAppButton } from "@/lib/whatsapp";
import { cn } from "@/lib/cn";

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path
        fill="currentColor"
        d="M12.04 2c-5.46 0-9.91 4.43-9.91 9.9 0 1.75.46 3.45 1.32 4.95L2 22l5.3-1.39c1.45.79 3.08 1.21 4.74 1.21h.01c5.46 0 9.91-4.43 9.91-9.9C21.96 6.43 17.5 2 12.04 2zm5.83 14.13c-.24.68-1.4 1.26-1.95 1.34-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.26-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.24-.27.64-.39 1.02-.39.12 0 .23 0 .33.01.29.01.44.03.63.49.2.48.67 1.65.73 1.77.06.12.1.27.02.43-.08.16-.12.27-.24.41-.12.14-.25.31-.36.42-.12.12-.24.24-.1.47.14.23.62 1.02 1.33 1.65.91.81 1.68 1.06 1.91 1.18.24.12.37.1.51-.06.14-.16.59-.69.75-.93.16-.24.31-.2.51-.12.2.08 1.28.6 1.5.71.22.11.36.16.41.25.06.09.06.53-.18 1.21z"
      />
    </svg>
  );
}

export function FloatingWhatsApp({ href, tooltip, label }: PublicWhatsAppButton) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="pointer-events-none fixed right-4 z-40 max-[320px]:right-3"
      style={{ bottom: "max(1rem, env(safe-area-inset-bottom, 0px))" }}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.86 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
    >
      <a
        href={href}
        target="_blank"
        rel="noreferrer noopener"
        aria-label={label}
        className={cn(
          "pointer-events-auto group relative flex size-[50px] items-center justify-center rounded-full",
          "bg-maroon text-soft shadow-[0_10px_24px_-10px_rgb(139_30_63_/_0.7)]",
          "transition-[transform,box-shadow] duration-200 ease-out",
          "hover:scale-105 hover:shadow-[0_14px_28px_-10px_rgb(139_30_63_/_0.85)]",
          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold",
          "motion-reduce:transform-none motion-reduce:hover:scale-100",
          "sm:size-[54px]",
        )}
      >
        <WhatsAppGlyph className="size-[22px] sm:size-6" />
        <span
          className={cn(
            "pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap rounded-md border border-white/10 bg-elevated px-2.5 py-1.5",
            "text-[0.72rem] text-soft opacity-0 shadow-lg transition-opacity duration-200",
            "group-hover:opacity-100 group-focus-visible:opacity-100",
            "lg:block",
          )}
        >
          {tooltip}
        </span>
      </a>
    </motion.div>
  );
}
