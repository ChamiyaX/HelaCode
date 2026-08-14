"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import {
  HelaCodeTransitionOverlay,
  type TransitionKind,
} from "@/components/brand/HelaCodeTransitionOverlay";
import { FirstLoadContext } from "@/components/providers/FirstLoad";
import {
  TRANSITION,
  isSkippableHref,
  publicPathFromAnchor,
  shouldPlayPublicTransition,
  transitionBeat,
} from "@/lib/page-transition";

export function HelaCodePageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(true);
  const [kind, setKind] = useState<TransitionKind>("boot");
  const [playId, setPlayId] = useState(0);
  const busy = useRef(true);
  const pendingPath = useRef<string | null>(null);
  const lastPath = useRef(pathname);
  const bootDone = useRef(false);
  const timers = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);

  const unlock = useCallback(() => {
    busy.current = false;
    pendingPath.current = null;
    bootDone.current = true;
  }, []);

  const runTimeline = useCallback(
    (nextKind: TransitionKind, href?: string, remount = true) => {
      clearTimers();
      busy.current = true;
      setKind(nextKind);
      if (remount) setPlayId((id) => id + 1);
      setActive(true);

      const reduced = Boolean(reduceMotion);
      const beat = transitionBeat(reduced);
      const navAt = beat.navAt;
      const doneAt = beat.doneAt;
      const exitMs = beat.exitMs;

      if (href) {
        const url = new URL(href, window.location.origin);
        pendingPath.current = url.pathname;
        router.prefetch(`${url.pathname}${url.search}`);
        timers.current.push(
          window.setTimeout(() => {
            router.push(href);
          }, navAt),
        );
      }

      timers.current.push(
        window.setTimeout(() => {
          setActive(false);
        }, doneAt),
      );
      timers.current.push(window.setTimeout(unlock, doneAt + exitMs));
      timers.current.push(window.setTimeout(unlock, TRANSITION.failsafe));
    },
    [clearTimers, reduceMotion, router, unlock],
  );

  useEffect(() => {
    busy.current = true;
    const beat = transitionBeat(Boolean(reduceMotion));
    timers.current.push(
      window.setTimeout(() => {
        setActive(false);
      }, beat.doneAt),
    );
    timers.current.push(window.setTimeout(unlock, beat.doneAt + beat.exitMs));
    timers.current.push(window.setTimeout(unlock, TRANSITION.failsafe));
    return clearTimers;
    // Refresh / first visit only — overlay already starts in the boot state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    if (lastPath.current === pathname) return;
    const expected = pendingPath.current;
    lastPath.current = pathname;

    if (expected && pathname === expected) {
      pendingPath.current = null;
      return;
    }

    if (!bootDone.current) return;

    runTimeline("history");
  }, [pathname, runTimeline]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      if (anchor.dataset.noTransition === "true") return;

      const raw = anchor.getAttribute("href");
      if (isSkippableHref(raw)) return;

      let url: URL;
      try {
        url = new URL(anchor.href);
      } catch {
        return;
      }

      if (!shouldPlayPublicTransition(pathname, url, window.location.origin)) return;

      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();

      if (busy.current) return;

      pendingPath.current = url.pathname;
      runTimeline("outbound", publicPathFromAnchor(anchor));
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, runTimeline]);

  useEffect(() => {
    document.documentElement.classList.toggle("helacode-transitioning", active);
    return () => document.documentElement.classList.remove("helacode-transitioning");
  }, [active]);

  const value = useMemo(() => ({ finished: !active }), [active]);

  return (
    <FirstLoadContext.Provider value={value}>
      <HelaCodeTransitionOverlay
        key={playId}
        active={active}
        kind={kind}
        reduced={reduceMotion}
      />
      {children}
    </FirstLoadContext.Provider>
  );
}
