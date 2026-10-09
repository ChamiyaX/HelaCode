"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const WARN_BEFORE_MS = 5 * 60 * 1000;
const FORCE_SHOW_MS = 60 * 1000;

function format(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Sessions end at a fixed time after sign-in. This reads that time from the server,
 * warns shortly before it, and signs out cleanly when it passes.
 */
export function SessionExpiryWarning({
  sessionEndpoint,
  logoutEndpoint,
  loginHref,
}: {
  sessionEndpoint: string;
  logoutEndpoint: string;
  loginHref: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const expiresAtRef = useRef<number | null>(null);
  const loggedOutRef = useRef(false);

  useEffect(() => {
    // Re-check on navigation when there is no live session yet (e.g. right after signing in).
    const known = expiresAtRef.current;
    if (known !== null && known > Date.now()) return;
    let cancelled = false;
    fetch(sessionEndpoint, { credentials: "same-origin", cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { expiresAt?: number | null } | null) => {
        if (cancelled) return;
        const next = typeof data?.expiresAt === "number" ? data.expiresAt : null;
        expiresAtRef.current = next;
        loggedOutRef.current = false;
        setNow(Date.now());
        setExpiresAt(next);
        setDismissed(false);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [sessionEndpoint, pathname]);

  useEffect(() => {
    if (expiresAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [expiresAt]);

  const remaining = expiresAt === null || now === 0 ? null : expiresAt - now;
  const expired = remaining !== null && remaining <= 0;

  useEffect(() => {
    if (!expired || loggedOutRef.current) return;
    loggedOutRef.current = true;
    fetch(logoutEndpoint, { method: "POST", credentials: "same-origin" })
      .catch(() => undefined)
      .finally(() => {
        expiresAtRef.current = null;
        setExpiresAt(null);
        router.replace(loginHref);
        router.refresh();
      });
  }, [expired, logoutEndpoint, loginHref, router]);

  if (remaining === null || remaining > WARN_BEFORE_MS) return null;
  if (dismissed && remaining > FORCE_SHOW_MS) return null;

  async function signOutNow() {
    setLeaving(true);
    try {
      await fetch(logoutEndpoint, { method: "POST", credentials: "same-origin" });
    } finally {
      expiresAtRef.current = null;
      setExpiresAt(null);
      setLeaving(false);
      router.replace(loginHref);
      router.refresh();
    }
  }

  return (
    <div
      role="alert"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[100] w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-gold/40 bg-obsidian/95 p-4 text-soft shadow-2xl backdrop-blur"
    >
      <p className="text-sm font-medium text-white">
        {expired ? "Session expired" : `Session ends in ${format(remaining)}`}
      </p>
      <p className="mt-1 text-[13px] leading-relaxed text-cool">
        {expired
          ? "Signing you out…"
          : "For your security you are signed out automatically one hour after signing in. Save your work, then sign in again to continue."}
      </p>
      {expired ? null : (
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => void signOutNow()}
            disabled={leaving}
            className="inline-flex min-h-9 items-center rounded-md bg-gold px-3 text-[13px] font-medium text-black transition hover:opacity-90 disabled:opacity-50"
          >
            {leaving ? "Signing out…" : "Sign out & sign in again"}
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="inline-flex min-h-9 items-center px-2 text-[13px] text-cool transition hover:text-white"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
