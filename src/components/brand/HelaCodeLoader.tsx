"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { cn } from "@/lib/cn";

export type LoaderPhase =
  | "void"
  | "particles"
  | "lines"
  | "glyphs"
  | "field"
  | "logo"
  | "bloom"
  | "ignite"
  | "settle"
  | "exit"
  | "complete";

type HelaCodeLoaderProps = {
  force?: boolean;
  onComplete?: () => void;
};

const SESSION_KEY = "helacode-loader-seen";

const PARTICLES = [
  { x: 8, y: 18, s: 1.2, d: "0s" },
  { x: 22, y: 72, s: 1.6, d: "0.4s" },
  { x: 14, y: 44, s: 1, d: "0.8s" },
  { x: 36, y: 12, s: 1.4, d: "0.2s" },
  { x: 48, y: 86, s: 1.1, d: "1s" },
  { x: 62, y: 24, s: 1.8, d: "0.6s" },
  { x: 78, y: 64, s: 1.2, d: "0.3s" },
  { x: 88, y: 16, s: 1.5, d: "0.9s" },
  { x: 91, y: 48, s: 1, d: "0.1s" },
  { x: 72, y: 88, s: 1.3, d: "0.7s" },
  { x: 41, y: 58, s: 1.1, d: "0.5s" },
  { x: 55, y: 38, s: 1.4, d: "1.1s" },
  { x: 18, y: 90, s: 1, d: "0.35s" },
  { x: 84, y: 78, s: 1.6, d: "0.85s" },
  { x: 6, y: 62, s: 1.2, d: "0.15s" },
  { x: 30, y: 32, s: 1, d: "0.55s" },
] as const;

const SEQUENCE: Array<[LoaderPhase, number]> = [
  ["particles", 220],
  ["lines", 280],
  ["glyphs", 280],
  ["field", 340],
  ["logo", 420],
  ["bloom", 300],
  ["ignite", 280],
  ["settle", 420],
  ["exit", 480],
];

function atLeast(current: LoaderPhase, target: LoaderPhase) {
  const order: LoaderPhase[] = [
    "void",
    "particles",
    "lines",
    "glyphs",
    "field",
    "logo",
    "bloom",
    "ignite",
    "settle",
    "exit",
    "complete",
  ];
  return order.indexOf(current) >= order.indexOf(target);
}

/**
 * Ignition sequence around the official HelaCode mark — never redrawn.
 */
export function HelaCodeLoader({ force = false, onComplete }: HelaCodeLoaderProps) {
  const reduceMotion = useReducedMotion();
  const [phase, setPhase] = useState<LoaderPhase>("void");
  const completed = useRef(false);

  const finish = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    setPhase("complete");
    if (!force) {
      sessionStorage.setItem(SESSION_KEY, "1");
    }
    onComplete?.();
  }, [force, onComplete]);

  useEffect(() => {
    const seen = !force && sessionStorage.getItem(SESSION_KEY) === "1";

    if (seen) {
      completed.current = true;
      const skip = window.setTimeout(() => {
        setPhase("complete");
        onComplete?.();
      }, 0);
      return () => window.clearTimeout(skip);
    }

    if (reduceMotion) {
      const reveal = window.setTimeout(() => setPhase("logo"), 0);
      const done = window.setTimeout(finish, 500);
      return () => {
        window.clearTimeout(reveal);
        window.clearTimeout(done);
      };
    }

    const timers: number[] = [];
    let elapsed = 0;
    for (const [nextPhase, wait] of SEQUENCE) {
      elapsed += wait;
      const id = window.setTimeout(() => {
        if (!completed.current) setPhase(nextPhase);
      }, elapsed);
      timers.push(id);
    }
    const done = window.setTimeout(finish, elapsed + 20);
    timers.push(done);

    return () => {
      for (const id of timers) window.clearTimeout(id);
    };
  }, [finish, force, onComplete, reduceMotion]);

  const show = phase !== "complete";
  const showParticles = atLeast(phase, "particles") && phase !== "exit";
  const showLines = atLeast(phase, "lines") && !atLeast(phase, "settle");
  const showGlyphs = atLeast(phase, "glyphs") && !atLeast(phase, "logo");
  const showField = atLeast(phase, "field");
  const showLogo = atLeast(phase, "logo");
  const ignite = phase === "ignite";

  const particleNodes = useMemo(
    () =>
      PARTICLES.map((p, i) => (
        <span
          key={i}
          className={cn(
            "spark-particle pointer-events-none absolute rounded-full",
            i % 2 === 0 ? "bg-maroon" : "bg-gold",
            i >= 8 && "hidden sm:block",
          )}
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.s,
            height: p.s,
            animationDelay: p.d,
            opacity: showParticles ? 0.55 : 0,
          }}
        />
      )),
    [showParticles],
  );

  return (
    <AnimatePresence>
      {show ? (
        <motion.div
          className="fixed inset-0 z-[80] overflow-hidden bg-obsidian"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          role="status"
          aria-live="polite"
          aria-busy="true"
          aria-label="HelaCode is loading"
        >
          <div className="absolute inset-0" aria-hidden>
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <div className="absolute left-1/4 top-1/3 h-40 w-40 rounded-full bg-maroon/18 blur-2xl sm:h-64 sm:w-64 sm:blur-3xl" />
              <div className="absolute right-1/4 bottom-1/4 hidden h-56 w-56 rounded-full bg-gold/10 blur-3xl sm:block" />
            </div>
            {particleNodes}

            <motion.span
              className="absolute left-1/2 top-[12%] h-px w-[min(72vw,38rem)] -translate-x-1/2 origin-center bg-gold/70"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{
                scaleX: showLines ? 1 : 0.4,
                opacity: showLines ? 0.85 : 0,
              }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.span
              className="absolute bottom-[12%] left-1/2 h-px w-[min(72vw,38rem)] -translate-x-1/2 origin-center bg-maroon/45"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{
                scaleX: showLines ? 1 : 0.4,
                opacity: showLines ? 0.6 : 0,
              }}
              transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.span
              className="absolute left-[12%] top-1/2 h-[min(56vh,28rem)] w-px -translate-y-1/2 origin-center bg-gold/35"
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{
                scaleY: showLines ? 1 : 0.3,
                opacity: showLines ? 0.55 : 0,
                x: showField ? 48 : 0,
              }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            />
            <motion.span
              className="absolute right-[12%] top-1/2 h-[min(56vh,28rem)] w-px -translate-y-1/2 origin-center bg-maroon/35"
              initial={{ scaleY: 0, opacity: 0 }}
              animate={{
                scaleY: showLines ? 1 : 0.3,
                opacity: showLines ? 0.55 : 0,
                x: showField ? -48 : 0,
              }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            />

            <motion.span
              className="absolute left-[18%] top-1/2 -translate-y-1/2 font-mono text-4xl text-soft/70 sm:text-6xl"
              initial={{ opacity: 0, x: -28 }}
              animate={{
                opacity: showGlyphs ? 1 : 0,
                x: showGlyphs ? 0 : showField ? 40 : -28,
              }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              {"<"}
            </motion.span>
            <motion.span
              className="absolute right-[18%] top-1/2 -translate-y-1/2 font-mono text-4xl text-soft/70 sm:text-6xl"
              initial={{ opacity: 0, x: 28 }}
              animate={{
                opacity: showGlyphs ? 1 : 0,
                x: showGlyphs ? 0 : showField ? -40 : 28,
              }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              {">"}
            </motion.span>
          </div>

          <div className="relative flex h-full flex-col items-center justify-center px-6">
            <motion.div
              className="relative bg-transparent"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{
                opacity: showLogo ? 1 : 0,
                scale: ignite ? 1.04 : showLogo ? 1 : 0.9,
              }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <motion.div
                className="overflow-hidden bg-transparent"
                initial={{ clipPath: "inset(100% 0 0 0)" }}
                animate={{
                  clipPath: showLogo ? "inset(0% 0 0 0)" : "inset(100% 0 0 0)",
                }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              >
                <HelaCodeLogo size="loader" priority onDark className="mx-auto max-w-full object-center" />
              </motion.div>

              <motion.span
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-maroon via-gold to-transparent"
                initial={{ opacity: 0, y: 0 }}
                animate={{
                  opacity: showLogo && !atLeast(phase, "settle") ? [0, 1, 0] : 0,
                  y: showLogo ? [0, 220] : 0,
                }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden
              />
            </motion.div>

            <motion.p
              className="mt-8 font-mono text-[0.65rem] uppercase tracking-[0.32em] text-gold"
              initial={{ opacity: 0 }}
              animate={{ opacity: atLeast(phase, "settle") && phase !== "exit" ? 1 : 0 }}
              transition={{ duration: 0.4 }}
            >
              HelaCode
            </motion.p>
          </div>

          <button
            type="button"
            onClick={finish}
            className="absolute bottom-6 right-6 text-[0.65rem] uppercase tracking-[0.22em] text-soft/50 hover:text-gold"
          >
            Skip
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
