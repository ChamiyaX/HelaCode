"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { NavbarBrand } from "@/components/layout/NavbarBrand";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Magnetic } from "@/components/motion/Magnetic";
import { aiChatbotNav, ctaRoute, isActivePath, primaryNav } from "@/lib/routes";
import { cn } from "@/lib/cn";

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [navPath, setNavPath] = useState(pathname);

  if (navPath !== pathname) {
    setNavPath(pathname);
    setOpen(false);
  }

  // Fully transparent over the top of the page; once scrolled, a see-through
  // tint of the page colour with blur, so the bar always matches the page under it.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    const frame = requestAnimationFrame(update);
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b pt-[env(safe-area-inset-top)]",
        "transition-[background-color,border-color,backdrop-filter] duration-300 ease-out motion-reduce:transition-none",
        open
          ? "border-white/[0.06] bg-obsidian"
          : scrolled
            ? "border-white/[0.05] bg-obsidian/55 backdrop-blur-xl backdrop-saturate-150"
            : "border-transparent bg-transparent",
      )}
    >
      <Container className="grid h-14 grid-cols-[1fr_auto] items-center gap-3 sm:h-16 lg:grid-cols-[1fr_auto_1fr] lg:gap-6">
        <NavbarBrand className="shrink-0 justify-self-start" />

        <nav className="hidden flex-nowrap items-center justify-center gap-3 lg:flex xl:gap-5" aria-label="Primary">
          {primaryNav.map((item) => {
            const active = isActivePath(pathname, item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative inline-flex h-10 shrink-0 items-center whitespace-nowrap text-[0.8125rem] tracking-[0.02em] transition-colors xl:text-sm",
                  "after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)]",
                  active
                    ? "text-gold after:scale-x-100"
                    : "text-soft/80 hover:text-gold hover:after:scale-x-100",
                )}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden shrink-0 items-center gap-4 justify-self-end lg:flex xl:gap-5">
          <a
            href={aiChatbotNav.href}
            target="_blank"
            rel="noopener"
            className="inline-flex h-10 items-center gap-1 whitespace-nowrap text-[0.8125rem] tracking-[0.02em] text-cyan transition-colors hover:text-gold xl:text-sm"
          >
            {aiChatbotNav.label}
            <ArrowUpRight className="size-3.5" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <Magnetic>
            <Button href={ctaRoute.href} size="sm">
              {ctaRoute.label}
            </Button>
          </Magnetic>
        </div>

        <div className="flex items-center gap-1 justify-self-end lg:hidden">
        <Button href={ctaRoute.href} size="sm" className="h-9 min-h-9 px-3.5 text-[0.8125rem]">
          Free Quote
        </Button>
        <button
          type="button"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-soft lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-navigation"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
        </div>
      </Container>

      <div
        id="mobile-navigation"
        className={cn(
          "overflow-hidden border-white/[0.06] bg-obsidian lg:hidden",
          "transition-[max-height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          open
            ? "max-h-[min(36rem,calc(100svh-3.5rem))] border-t opacity-100"
            : "pointer-events-none max-h-0 border-t-0 opacity-0",
        )}
        aria-hidden={!open}
      >
        <Container className="flex flex-col gap-1 py-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          {primaryNav.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-12 items-center py-2 text-lg",
                  active ? "text-gold" : "text-soft",
                )}
                aria-current={active ? "page" : undefined}
              >
                {item.label}
              </Link>
            );
          })}
          <a
            href={aiChatbotNav.href}
            target="_blank"
            rel="noopener"
            className="flex min-h-12 items-center gap-1.5 py-2 text-lg text-cyan"
          >
            {aiChatbotNav.label}
            <ArrowUpRight className="size-4" aria-hidden />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
          <Button href={ctaRoute.href} className="mt-4 w-full">
            {ctaRoute.label}
          </Button>
        </Container>
      </div>
    </header>
  );
}
