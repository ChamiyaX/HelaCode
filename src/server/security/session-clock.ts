import { createHmac, timingSafeEqual } from "crypto";

/**
 * Absolute (non-sliding) session lifetime. Supabase refreshes its own cookies on
 * every request, so a separate signed cookie fixed at sign-in time enforces the cap.
 */
export const SESSION_MAX_AGE_SEC = 60 * 60;
export const ADMIN_CLOCK_COOKIE = "hc_admin_clock";

function secret() {
  return (process.env.ADMIN_SESSION_SECRET ?? process.env.PORTAL_SESSION_SECRET ?? "").trim();
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(`admin-clock:${value}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function createAdminClockValue(now = Date.now()) {
  if (secret().length < 32) throw new Error("PORTAL_SESSION_SECRET must be set (32+ characters).");
  const exp = String(Math.floor(now / 1000) + SESSION_MAX_AGE_SEC);
  return `${exp}.${sign(exp)}`;
}

/** Fails closed: a missing secret, missing cookie, bad signature, or expired timestamp is invalid. */
export function isAdminClockValid(value: string | undefined | null, now = Date.now()) {
  if (!value || secret().length < 32) return false;
  const [expRaw, signature, extra] = value.split(".");
  if (!expRaw || !signature || extra !== undefined) return false;
  if (!safeEqual(signature, sign(expRaw))) return false;
  const exp = Number(expRaw);
  const nowSec = Math.floor(now / 1000);
  return Number.isFinite(exp) && exp > nowSec && exp <= nowSec + SESSION_MAX_AGE_SEC + 60;
}

/** Expiry as epoch milliseconds, or null when the cookie is not valid. */
export function adminClockExpiresAt(value: string | undefined | null, now = Date.now()) {
  if (!isAdminClockValid(value, now)) return null;
  return Number(value!.split(".")[0]) * 1000;
}

export const adminClockCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE_SEC,
};
