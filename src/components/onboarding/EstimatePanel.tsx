"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ESTIMATE_DISCLAIMER, formatEstimateTotal, formatLkr } from "@/lib/pricing/format";
import type { ProjectEstimate } from "@/lib/pricing/types";
import { cn } from "@/lib/cn";

export function EstimatePanel({ estimate, compact = false }: { estimate: ProjectEstimate; compact?: boolean }) {
  const reduceMotion = useReducedMotion();
  const totalLabel = formatEstimateTotal(estimate);

  return (
    <aside
      className={cn(
        "border border-gold/25 bg-gradient-to-br from-maroon/20 via-graphite to-obsidian",
        compact ? "rounded-2xl p-4 sm:p-5" : "rounded-3xl p-5 sm:p-7",
      )}
      aria-live="polite"
    >
      <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-gold">Estimated Project Cost</p>
      <AnimatePresence mode="wait">
        <motion.p
          key={totalLabel}
          initial={reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
          transition={{ duration: 0.22 }}
          className="mt-3 break-words font-display text-2xl tracking-tight text-soft sm:text-3xl md:text-4xl"
        >
          {totalLabel}
        </motion.p>
      </AnimatePresence>

      {estimate.lines.length ? (
        <ul className="mt-6 space-y-3 border-t border-white/10 pt-5">
          {estimate.lines.map((line, index) => (
            <li key={line.ruleId ?? `${line.label}-${index}`} className="flex items-start justify-between gap-3 text-sm">
              <span className="min-w-0 text-cool">
                <span className="break-words text-soft">{line.label}</span>
                {line.kind === "base" ? (
                  <span className="mt-0.5 block text-[0.7rem] uppercase tracking-[0.14em] text-gold/70">Base</span>
                ) : null}
              </span>
              <span className="shrink-0 tabular-nums text-soft">
                {line.custom ? "Custom quote" : formatLkr(line.amount)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-5 text-sm leading-relaxed text-cool">
          Choose a project type to see an estimate. Features and extras update this total as you answer.
        </p>
      )}

      {estimate.lines.length ? (
        <div className="mt-5 space-y-2 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between gap-4 text-cool">
            <span>Subtotal</span>
            <span className="tabular-nums text-soft">{formatLkr(estimate.subtotal)}</span>
          </div>
          <div className="flex justify-between gap-4 font-medium text-soft">
            <span>Estimated total</span>
            <span className="tabular-nums">{totalLabel}</span>
          </div>
        </div>
      ) : null}

      <p className="mt-5 text-xs leading-relaxed text-cool/90">{ESTIMATE_DISCLAIMER}</p>
    </aside>
  );
}
