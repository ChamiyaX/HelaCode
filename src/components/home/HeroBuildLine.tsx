"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const phrases = [
  "Modern Websites",
  "Web Applications",
  "Digital Experiences",
  "Creative Projects",
] as const;

const ease = [0.22, 1, 0.36, 1] as const;
const HOLD_MS = 2200;
const DURATION = 0.5;

const phraseClass =
  "whitespace-nowrap font-display text-[1.05rem] leading-[1.55] tracking-[-0.02em] sm:text-xl";

export function HeroBuildLine({ play = true }: { play?: boolean }) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const longest = phrases.reduce((a, b) => (a.length >= b.length ? a : b));

  useEffect(() => {
    if (!play || reduceMotion) return;
    const id = window.setTimeout(() => {
      setIndex((current) => (current + 1) % phrases.length);
    }, HOLD_MS);
    return () => window.clearTimeout(id);
  }, [index, play, reduceMotion]);

  return (
    <p className="m-0 min-w-0 max-w-full overflow-visible text-soft">
      <span className="block font-mono text-[0.65rem] uppercase tracking-[0.24em] text-soft/80 sm:text-[0.7rem] sm:tracking-[0.28em]">
        I build
      </span>
      <span className="relative mt-1.5 block overflow-visible pb-[0.22em]">
        <span className={`${phraseClass} invisible block`} aria-hidden>
          {longest}
        </span>
        {reduceMotion || !play ? (
          <span className={`${phraseClass} absolute left-0 top-0 text-gold`}>{phrases[0]}</span>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={phrases[index]}
              className={`${phraseClass} absolute left-0 top-0 overflow-visible text-gold`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: DURATION, ease }}
              aria-live="polite"
            >
              {phrases[index]}
            </motion.span>
          </AnimatePresence>
        )}
      </span>
    </p>
  );
}
