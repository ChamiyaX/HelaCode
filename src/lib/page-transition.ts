import { isPrivateAppPath } from "@/platform/surfaces";

export const TRANSITION = {
  cover: 280,
  navigate: 420,
  total: 1200,
  mobileNavigate: 340,
  mobileTotal: 960,
  reduced: 180,
  reducedNavigate: 60,
  failsafe: 2200,
} as const;

export function isCompactViewport() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(max-width: 768px)").matches;
}

export function transitionBeat(reduceMotion: boolean) {
  if (reduceMotion) {
    return { navAt: TRANSITION.reducedNavigate, doneAt: TRANSITION.reduced, exitMs: 160 };
  }
  if (isCompactViewport()) {
    return { navAt: TRANSITION.mobileNavigate, doneAt: TRANSITION.mobileTotal, exitMs: 220 };
  }
  return { navAt: TRANSITION.navigate, doneAt: TRANSITION.total, exitMs: 320 };
}

export function isSkippableHref(href: string | null) {
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return true;
  }
  return href.startsWith("javascript:");
}

export function publicPathFromAnchor(anchor: HTMLAnchorElement) {
  return `${anchor.pathname}${anchor.search}${anchor.hash}`;
}

export function shouldPlayPublicTransition(fromPath: string, url: URL, origin: string) {
  if (url.origin !== origin) return false;
  if (isPrivateAppPath(url.pathname)) return false;
  if (url.pathname === fromPath) return false;
  return true;
}
