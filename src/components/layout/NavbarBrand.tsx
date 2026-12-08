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
      const scrolled = window.scrollY;
      if (!logo) {
        // Hero not in the page yet: keep the brand out while near the top.
        setHeroVisible(scrolled < 160);
        return;
      }
      const headerBottom = header?.getBoundingClientRect().bottom ?? 64;
      const logoBottom = logo.getBoundingClientRect().bottom;
      // Wait until most of the hero logo has gone under the (see-through) bar.
      setHeroVisible(scrolled < 8 || logoBottom > headerBottom * 0.5);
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

  return onHome && heroVisible;
}

export function NavbarBrand({ className, staticMark = false }: NavbarBrandProps) {
  const reduceMotion = useReducedMotion();
  const hidden = useHeroLogoHidden();
  const { finished } = useFirstLoad();
  const [play, setPlay] = useState(staticMark);

  if (!play && (staticMark || finished || reduceMotion)) {
    setPlay(true);
  }

  const instant = Boolean(reduceMotion) || staticMark;

  // While the hero logo is on screen the brand is not rendered at all (not just
  // made transparent), so the two logos can never be drawn on top of each other.
  if (hidden) return <span aria-hidden className={cn("block h-8", className)} />;

  return (
    <Link
      href="/"
      aria-label="HelaCode home"
      className={cn(
        "inline-flex min-w-0 max-w-[calc(100vw-5.5rem)] items-center gap-2 bg-transparent sm:max-w-none sm:gap-2.5",
        "helacode-brand-in",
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
