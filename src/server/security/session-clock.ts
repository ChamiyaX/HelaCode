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

/** Signed over the expiry AND the Supabase user id, so a clock cookie cannot be replayed with another account's session. */
function sign(value: string, userId: string) {
  return createHmac("sha256", secret()).update(`admin-clock:${userId}:${value}`).digest("hex");
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export function createAdminClockValue(userId: string, now = Date.now()) {
  if (secret().length < 32) throw new Error("ADMIN_SESSION_SECRET must be set (32+ characters).");
  if (!userId) throw new Error("A user id is required for the admin session clock.");
  const exp = String(Math.floor(now / 1000) + SESSION_MAX_AGE_SEC);
  return `${exp}.${sign(exp, userId)}`;
}

/** Fails closed: a missing secret, missing cookie, bad signature, or expired timestamp is invalid. */
export function isAdminClockValid(value: string | undefined | null, userId: string | undefined | null, now = Date.now()) {
  if (!value || !userId || secret().length < 32) return false;
  const [expRaw, signature, extra] = value.split(".");
  if (!expRaw || !signature || extra !== undefined) return false;
  if (!safeEqual(signature, sign(expRaw, userId))) return false;
  const exp = Number(expRaw);
  const nowSec = Math.floor(now / 1000);
  return Number.isFinite(exp) && exp > nowSec && exp <= nowSec + SESSION_MAX_AGE_SEC + 60;
}

/** Expiry as epoch milliseconds, or null when the cookie is not valid. */
export function adminClockExpiresAt(value: string | undefined | null, userId: string | undefined | null, now = Date.now()) {
  if (!isAdminClockValid(value, userId, now)) return null;
  return Number(value!.split(".")[0]) * 1000;
}

export const adminClockCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: SESSION_MAX_AGE_SEC,
};
