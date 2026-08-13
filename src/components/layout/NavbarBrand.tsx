"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { useFirstLoad } from "@/components/providers/FirstLoad";
import { cn } from "@/lib/cn";

const ease = [0.22, 1, 0.36, 1] as const;

type NavbarBrandProps = {
  className?: string;
  staticMark?: boolean;
};

export function NavbarBrand({ className, staticMark = false }: NavbarBrandProps) {
  const reduceMotion = useReducedMotion();
  const { finished } = useFirstLoad();
  const started = useRef(staticMark);
  const [play, setPlay] = useState(staticMark);

  useEffect(() => {
    if (staticMark || started.current) return;
    if (!finished && !reduceMotion) return;
    started.current = true;
    setPlay(true);
  }, [finished, reduceMotion, staticMark]);

  const instant = Boolean(reduceMotion) || staticMark;

  return (
    <Link
      href="/"
      aria-label="HelaCode home"
      className={cn(
        "inline-flex min-w-0 max-w-[calc(100vw-5.5rem)] items-center gap-2 bg-transparent sm:max-w-none sm:gap-2.5",
        className,
      )}
    >
      <motion.span
        className="inline-flex shrink-0 items-center"
        initial={instant ? false : { opacity: 0, scale: 0.96 }}
        animate={play || instant ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
        transition={{ duration: instant ? 0 : 0.48, ease }}
      >
        <HelaCodeLogo
          size="nav"
          priority={!staticMark}
          alt=""
          sizes="48px"
          className="object-left"
        />
      </motion.span>
      <motion.span
        aria-hidden="true"
        className="truncate font-sans text-[0.8125rem] font-semibold tracking-[0.06em] text-soft sm:text-sm md:text-[0.9375rem]"
        initial={instant ? false : { opacity: 0, x: -8, filter: "blur(4px)" }}
        animate={
          play || instant
            ? { opacity: 1, x: 0, filter: "none" }
            : { opacity: 0, x: -8, filter: "blur(4px)" }
        }
        transition={{
          duration: instant ? 0 : 0.52,
          delay: instant ? 0 : 0.16,
          ease,
        }}
      >
        HelaCode
      </motion.span>
    </Link>
  );
}
