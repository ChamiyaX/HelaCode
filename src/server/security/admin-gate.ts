import { createHash, createHmac, timingSafeEqual } from "crypto";

/**
 * Hidden admin entrance.
 *
 * When ADMIN_ENTRY_KEY is set, the admin area does not exist for the public:
 * every /admin and /api/admin URL answers 404 unless the browser carries the
 * signed gate cookie. The cookie is issued only by visiting the secret link
 *   /admin/enter/<ADMIN_ENTRY_KEY>
 * which then redirects to the sign-in page. The gate is an extra layer: the
 * normal admin sign-in (password + two-factor) is still required behind it.
 */
export const ADMIN_GATE_COOKIE = "hc_admin_gate";
export const ADMIN_ENTRY_PREFIX = "/admin/enter/";
const GATE_MAX_AGE_SEC = 60 * 60 * 24 * 30;
const MIN_KEY_LENGTH = 16;

function entryKey() {
  return (process.env.ADMIN_ENTRY_KEY ?? "").trim();
}

function secret() {
  return (process.env.ADMIN_SESSION_SECRET ?? process.env.PORTAL_SESSION_SECRET ?? "").trim();
}

/** True when a long enough ADMIN_ENTRY_KEY is configured, so the admin area is hidden. */
export function isAdminGateEnabled() {
  return entryKey().length >= MIN_KEY_LENGTH;
}

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

/** Constant-time comparison of a candidate entry key with ADMIN_ENTRY_KEY. */
export function adminEntryKeyMatches(candidate: string) {
  if (!isAdminGateEnabled() || !candidate) return false;
  return timingSafeEqual(digest(candidate), digest(entryKey()));
}

function sign(value: string) {
  // The key is part of the signature so rotating ADMIN_ENTRY_KEY revokes every gate cookie.
  return createHmac("sha256", secret()).update(`admin-gate:${entryKey()}:${value}`).digest("hex");
}

export function createAdminGateValue(now = Date.now()) {
  if (secret().length < 32) throw new Error("ADMIN_SESSION_SECRET must be set (32+ characters).");
  const exp = String(Math.floor(now / 1000) + GATE_MAX_AGE_SEC);
  return `${exp}.${sign(exp)}`;
}

/** When the gate is disabled every request passes; otherwise the cookie must be valid. */
export function isAdminGateOpen(value: string | undefined | null, now = Date.now()) {
  if (!isAdminGateEnabled()) return true;
  if (!value || secret().length < 32) return false;
  const [expRaw, signature, extra] = value.split(".");
  if (!expRaw || !signature || extra !== undefined) return false;
  const expected = Buffer.from(sign(expRaw));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  const exp = Number(expRaw);
  const nowSec = Math.floor(now / 1000);
  return Number.isFinite(exp) && exp > nowSec && exp <= nowSec + GATE_MAX_AGE_SEC + 60;
}

export const adminGateCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: GATE_MAX_AGE_SEC,
};
