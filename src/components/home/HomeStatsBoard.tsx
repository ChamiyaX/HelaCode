"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Briefcase,
  Calendar,
  FolderKanban,
  Star,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useInView, useReducedMotion } from "motion/react";
import { Container } from "@/components/ui/Container";
import { parseStatNumber, type PortfolioStat, type PortfolioStatIcon } from "@/lib/stats";
import { cn } from "@/lib/cn";

const icons: Record<Exclude<PortfolioStatIcon, "none">, LucideIcon> = {
  folder: FolderKanban,
  calendar: Calendar,
  users: Users,
  star: Star,
  briefcase: Briefcase,
};

function formatCount(amount: number, decimals: number) {
  if (decimals > 0) return amount.toFixed(decimals);
  return String(Math.round(amount));
}

function StatValue({ value, suffix, play }: { value: string; suffix: string; play: boolean }) {
  const parsed = useMemo(() => parseStatNumber(value), [value]);
  const reduceMotion = useReducedMotion();
  const animating = Boolean(parsed && play && !reduceMotion);
  const [animated, setAnimated] = useState<string | null>(null);

  useEffect(() => {
    if (!parsed || !play || reduceMotion) return;

    const duration = 1100;
    const start = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      const current = parsed.amount * eased;
      setAnimated(`${parsed.prefix}${formatCount(current, parsed.decimals)}`);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setAnimated(value);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [parsed, play, reduceMotion, value]);

  const display =
    animating && parsed
      ? (animated ?? `${parsed.prefix}${formatCount(0, parsed.decimals)}`)
      : value;

  return (
    <p className="font-display text-[1.65rem] leading-none tracking-[-0.03em] text-soft sm:text-[1.85rem]">
      {display}
      {suffix ? <span className="text-gold">{suffix}</span> : null}
    </p>
  );
}

export function HomeStatsBoard({ items }: { items: PortfolioStat[] }) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });

  return (
    <section ref={ref} className="relative py-12 sm:py-16 lg:py-20">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
      <Container>
        <p className="text-center font-mono text-[0.68rem] uppercase tracking-[0.28em] text-cyan">
          Overview
        </p>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-cool sm:text-base">
          Real work. Real experience. Long-term relationships.
        </p>
        <ul className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-white/[0.07] bg-white/[0.06] lg:grid-cols-4">
          {items.map((item) => {
            const Icon = item.icon !== "none" ? icons[item.icon] : null;
            return (
              <li
                key={item.key}
                className={cn(
                  "flex min-w-0 flex-col items-center bg-elevated/80 px-3 py-7 text-center sm:px-5 sm:py-8",
                )}
              >
                {Icon ? <Icon className="mb-3 size-4 text-gold" aria-hidden /> : null}
                <StatValue value={item.value} suffix={item.suffix} play={inView} />
                <p className="mt-3 max-w-[11rem] text-[0.72rem] leading-snug text-cool sm:text-sm">
                  {item.label}
                </p>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
