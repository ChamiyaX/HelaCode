"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { useFirstLoad } from "@/components/providers/FirstLoad";
import { cn } from "@/lib/cn";

const ease = [0.22, 1, 0.36, 1] as const;

type NavbarBrandProps = {
  className?: string;
  staticMark?: boolean;
};

/**
 * On the home page the hero already shows the big logo, so the navbar brand
 * stays hidden until that logo has scrolled up under the navbar, then fades in.
 * Every other page shows the brand straight away.
 *
 * The check measures the hero logo against the real header on every scroll and
 * resize. At the very top of the page the brand is always hidden, so a slow first
 * load (hero streamed in after the header, late fonts or images, mobile toolbars)
 * can never show both logos on top of each other.
 */
function useHeroLogoHidden() {
  const pathname = usePathname();
  const onHome = pathname === "/";
  const [heroVisible, setHeroVisible] = useState(onHome);
  const [trackedPath, setTrackedPath] = useState(pathname);

  if (trackedPath !== pathname) {
    setTrackedPath(pathname);
    setHeroVisible(onHome);
  }

  useEffect(() => {
    if (!onHome) return undefined;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const logo = document.querySelector("[data-hero-logo]");
      const header = document.querySelector("header");
      if (!logo) {
        // Hero not in the page yet: keep the brand hidden while at the top.
        setHeroVisible(window.scrollY < 160);
        return;
      }
      const headerBottom = header?.getBoundingClientRect().bottom ?? 64;
      const logoBottom = logo.getBoundingClientRect().bottom;
      setHeroVisible(window.scrollY < 4 || logoBottom > headerBottom);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("load", schedule);
    // Catch the hero arriving or resizing after the header (streaming, fonts, images).
    const mutations = new MutationObserver(schedule);
    mutations.observe(document.body, { childList: true, subtree: true });
    const stopWatching = window.setTimeout(() => mutations.disconnect(), 5000);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("load", schedule);
      mutations.disconnect();
      window.clearTimeout(stopWatching);
    };
  }, [onHome, pathname]);

  return { onHome, hidden: onHome && heroVisible };
}

export function NavbarBrand({ className, staticMark = false }: NavbarBrandProps) {
  const reduceMotion = useReducedMotion();
  const { onHome, hidden } = useHeroLogoHidden();
  const { finished } = useFirstLoad();
  const [play, setPlay] = useState(staticMark);

  if (!play && (staticMark || finished || reduceMotion)) {
    setPlay(true);
  }

  const instant = Boolean(reduceMotion) || staticMark;

  return (
    <Link
      href="/"
      aria-label="HelaCode home"
      data-home-brand={onHome || undefined}
      aria-hidden={hidden || undefined}
      tabIndex={hidden ? -1 : undefined}
      className={cn(
        "inline-flex min-w-0 max-w-[calc(100vw-5.5rem)] items-center gap-2 bg-transparent sm:max-w-none sm:gap-2.5",
        "transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        hidden ? "pointer-events-none -translate-y-1 opacity-0" : "translate-y-0 opacity-100",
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
