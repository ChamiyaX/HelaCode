import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { SESSION_MAX_AGE_SEC } from "@/server/security/session-clock";

export const PORTAL_COOKIE = "hc_portal";
const MAX_AGE_SEC = SESSION_MAX_AGE_SEC;

/**
 * Dedicated HMAC secret for portal cookies.
 * Never falls back to the Supabase service role key.
 */
function secret() {
  const value = (process.env.PORTAL_SESSION_SECRET ?? "").trim();
  return value;
}

export function isPortalSessionSecretConfigured() {
  return secret().length >= 32;
}

function requireSecret() {
  if (!isPortalSessionSecretConfigured()) {
    throw new Error("PORTAL_SESSION_SECRET must be set (32+ characters).");
  }
  return secret();
}

function sign(value: string) {
  return createHmac("sha256", requireSecret()).update(value).digest("hex");
}

function safeEqual(a: string, b: string) {
  try {
    const left = Buffer.from(a);
    const right = Buffer.from(b);
    if (left.length !== right.length) return false;
    return timingSafeEqual(left, right);
  } catch {
    return false;
  }
}

/** Binds the session to the onboarding phone. Changing the project phone invalidates old cookies. */
export function phoneFingerprint(phoneDigits: string) {
  return createHmac("sha256", requireSecret()).update(`portal-phone:${phoneDigits}`).digest("hex").slice(0, 24);
}

export type PortalSession = {
  projectId: string;
  reference: string;
  phoneFingerprint: string;
  exp: number;
};

export function encodePortalSession(
  session: Omit<PortalSession, "exp"> & { exp?: number },
) {
  const exp = session.exp ?? Math.floor(Date.now() / 1000) + MAX_AGE_SEC;
  const body = `${session.projectId}.${session.reference}.${session.phoneFingerprint}.${exp}`;
  return `${body}.${sign(body)}`;
}

export function decodePortalSession(token: string | undefined | null): PortalSession | null {
  if (!token || !isPortalSessionSecretConfigured()) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [projectId, reference, phoneFp, expRaw, signature] = parts;
  const body = `${projectId}.${reference}.${phoneFp}.${expRaw}`;
  if (!safeEqual(signature ?? "", sign(body))) return null;
  const exp = Number(expRaw);
  const nowSec = Math.floor(Date.now() / 1000);
  // Cookies minted under the old 14-day lifetime carry a far-future exp and are rejected.
  if (!Number.isFinite(exp) || exp < nowSec || exp > nowSec + MAX_AGE_SEC + 60) return null;
  if (!projectId || !reference || !phoneFp) return null;
  if (!/^HC-[0-9]{4}-[0-9]{3,}$/.test(reference)) return null;
  return { projectId, reference, phoneFingerprint: phoneFp, exp };
}

export async function setPortalSessionCookie(session: Omit<PortalSession, "exp">) {
  const store = await cookies();
  store.set(PORTAL_COOKIE, encodePortalSession(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SEC,
  });
}

export async function clearPortalSessionCookie() {
  const store = await cookies();
  store.set(PORTAL_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function readPortalSession() {
  const store = await cookies();
  return decodePortalSession(store.get(PORTAL_COOKIE)?.value);
}
