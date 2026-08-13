"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { cn } from "@/lib/cn";

export type TransitionKind = "boot" | "outbound" | "history";

type HelaCodeTransitionOverlayProps = {
  active: boolean;
  kind: TransitionKind;
  reduced?: boolean | null;
};

const ease = [0.22, 1, 0.36, 1] as const;

/**
 * Cinematic brand veil between public routes. Uses the official logo as-is.
 */
export function HelaCodeTransitionOverlay({
  active,
  kind,
  reduced = false,
}: HelaCodeTransitionOverlayProps) {
  const prefersReduced = useReducedMotion();
  const short = Boolean(reduced || prefersReduced);
  const instantCover = kind === "boot" || kind === "history" || short;

  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          className="pointer-events-auto fixed inset-0 z-[80] overflow-hidden bg-obsidian"
          initial={{ opacity: instantCover ? 1 : 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: short ? 0.16 : 0.32, ease }}
          role="status"
          aria-live="polite"
          aria-busy="true"
          aria-label="HelaCode page transition"
        >
          {short ? (
            <div className="flex h-full items-center justify-center">
              <HelaCodeLogo size="lg" priority onDark className="mx-auto opacity-80" />
            </div>
          ) : (
            <OverlaySequence />
          )}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function OverlaySequence() {
  return (
    <div className="absolute inset-0">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <motion.div
          className="absolute left-1/2 top-1/3 h-56 w-56 -translate-x-1/2 rounded-full bg-maroon/20 blur-3xl sm:h-64 sm:w-64"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.45, delay: 0.08, ease }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 hidden h-40 w-40 rounded-full bg-gold/8 blur-3xl sm:block"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.16, ease }}
        />
      </div>

      <motion.span
        className="pointer-events-none absolute left-1/2 top-[18%] h-px w-[min(64vw,28rem)] -translate-x-1/2 origin-center bg-gold/55"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 0.7 }}
        transition={{ duration: 0.5, delay: 0.12, ease }}
        aria-hidden
      />
      <motion.span
        className="pointer-events-none absolute bottom-[18%] left-1/2 h-px w-[min(64vw,28rem)] -translate-x-1/2 origin-center bg-maroon/40"
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: 0.55 }}
        transition={{ duration: 0.5, delay: 0.18, ease }}
        aria-hidden
      />
      <motion.span
        className="pointer-events-none absolute left-[14%] top-1/2 hidden h-[min(42vh,20rem)] w-px -translate-y-1/2 origin-center bg-gold/30 sm:block"
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 0.5 }}
        transition={{ duration: 0.55, delay: 0.14, ease }}
        aria-hidden
      />
      <motion.span
        className="pointer-events-none absolute right-[14%] top-1/2 hidden h-[min(42vh,20rem)] w-px -translate-y-1/2 origin-center bg-maroon/30 sm:block"
        initial={{ scaleY: 0, opacity: 0 }}
        animate={{ scaleY: 1, opacity: 0.45 }}
        transition={{ duration: 0.55, delay: 0.2, ease }}
        aria-hidden
      />

      <div className="relative flex h-full flex-col items-center justify-center px-6">
        <motion.div
          className="relative bg-transparent"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: [0, 1, 1, 0], scale: [0.94, 1, 1.03, 1.06] }}
          transition={{ duration: 1.12, delay: 0.22, ease, times: [0, 0.28, 0.72, 1] }}
        >
          <HelaCodeLogo
            size="loader"
            priority
            onDark
            sizes="(max-width: 640px) 192px, 224px"
            className="mx-auto"
          />
          <motion.span
            className={cn(
              "pointer-events-none absolute inset-y-3 w-16 -skew-x-12",
              "bg-gradient-to-r from-transparent via-bright/45 to-transparent",
            )}
            initial={{ left: "-20%", opacity: 0 }}
            animate={{ left: "110%", opacity: [0, 0.85, 0] }}
            transition={{ duration: 0.55, delay: 0.48, ease }}
            aria-hidden
          />
        </motion.div>
      </div>
    </div>
  );
}
