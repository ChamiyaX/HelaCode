import "server-only";
import { isRateLimitedReadonly, recordRateLimitHit } from "@/lib/rate-limit";
import { isServiceRoleConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";

/**
 * Admin sign-in audit log and rate limiting.
 *
 * Failures are stored in public.admin_login_attempts so limits hold across
 * server instances and restarts (the in-memory limiter alone resets on every
 * cold start). If the table or service role is missing, the in-memory limiter
 * is used so sign-in never breaks.
 */

export type LoginAttemptKind = "password" | "mfa";

export type LoginAttempt = {
  kind: LoginAttemptKind;
  success: boolean;
  email?: string;
  ip: string;
  userAgent?: string;
  reason?: string;
};

export const LOGIN_WINDOW_MS = 15 * 60 * 1000;

/** Failed attempts allowed inside LOGIN_WINDOW_MS before the scope is locked. */
export const LOGIN_LIMITS = {
  /** One IP, any account. */
  ip: 20,
  /** One IP + one account. */
  ipEmail: 5,
  /** One account from every IP: slows a distributed guessing attack. */
  email: 30,
  /** Wrong two-factor codes for one account. */
  mfa: 5,
} as const;

function clip(value: string | undefined, max: number) {
  return (value ?? "").slice(0, max);
}

function memoryKey(kind: LoginAttemptKind, scope: string) {
  return `admin-login-fail:${kind}:${scope}`;
}

function memoryScopes(attempt: LoginAttempt) {
  const email = (attempt.email ?? "").toLowerCase();
  if (attempt.kind === "mfa") return [memoryKey("mfa", email)];
  return [
    memoryKey("password", `ip:${attempt.ip}`),
    memoryKey("password", `ip-email:${attempt.ip}:${email}`),
    memoryKey("password", `email:${email}`),
  ];
}

export async function recordLoginAttempt(attempt: LoginAttempt) {
  if (!attempt.success) {
    memoryScopes(attempt).forEach((key) => recordRateLimitHit(key, LOGIN_WINDOW_MS));
  }
  if (!isServiceRoleConfigured()) return;
  try {
    const { error } = await createServiceClient()
      .from("admin_login_attempts")
      .insert({
        kind: attempt.kind,
        success: attempt.success,
        email: clip(attempt.email?.toLowerCase(), 254),
        ip: clip(attempt.ip, 64),
        user_agent: clip(attempt.userAgent, 300),
        reason: clip(attempt.reason, 120),
      });
    if (error) console.error("[admin-login] audit insert failed", error.message);
  } catch (error) {
    console.error("[admin-login] audit insert failed", error instanceof Error ? error.message : error);
  }
}

async function countFailures(
  kind: LoginAttemptKind,
  filter: { ip?: string; email?: string },
): Promise<number | null> {
  if (!isServiceRoleConfigured()) return null;
  try {
    let query = createServiceClient()
      .from("admin_login_attempts")
      .select("id", { count: "exact", head: true })
      .eq("kind", kind)
      .eq("success", false)
      .gte("created_at", new Date(Date.now() - LOGIN_WINDOW_MS).toISOString());
    if (filter.ip) query = query.eq("ip", filter.ip);
    if (filter.email) query = query.eq("email", filter.email.toLowerCase());
    const { count, error } = await query;
    if (error) return null;
    return count ?? 0;
  } catch {
    return null;
  }
}

/** True when the IP or account has too many recent failures. */
export async function isPasswordLoginLocked(ip: string, email?: string) {
  const normalized = (email ?? "").toLowerCase();
  const checks: Array<[number, LoginAttemptKind, { ip?: string; email?: string }, string]> = [
    [LOGIN_LIMITS.ip, "password", { ip }, memoryKey("password", `ip:${ip}`)],
  ];
  if (normalized) {
    checks.push(
      [LOGIN_LIMITS.ipEmail, "password", { ip, email: normalized }, memoryKey("password", `ip-email:${ip}:${normalized}`)],
      [LOGIN_LIMITS.email, "password", { email: normalized }, memoryKey("password", `email:${normalized}`)],
    );
  }
  for (const [limit, kind, filter, key] of checks) {
    if (isRateLimitedReadonly(key, limit, LOGIN_WINDOW_MS)) return true;
    const stored = await countFailures(kind, filter);
    if (stored !== null && stored >= limit) return true;
  }
  return false;
}

export async function isMfaLocked(email: string) {
  const normalized = email.toLowerCase();
  if (isRateLimitedReadonly(memoryKey("mfa", normalized), LOGIN_LIMITS.mfa, LOGIN_WINDOW_MS)) return true;
  const stored = await countFailures("mfa", { email: normalized });
  return stored !== null && stored >= LOGIN_LIMITS.mfa;
}

export type LoginActivity = {
  id: number;
  createdAt: string;
  kind: LoginAttemptKind;
  success: boolean;
  email: string;
  ip: string;
  userAgent: string;
  reason: string;
};

export async function listRecentLoginActivity(limit = 25): Promise<LoginActivity[] | null> {
  if (!isServiceRoleConfigured()) return null;
  const { data, error } = await createServiceClient()
    .from("admin_login_attempts")
    .select("id, created_at, kind, success, email, ip, user_agent, reason")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error || !data) return null;
  return data.map((row) => ({
    id: Number(row.id),
    createdAt: String(row.created_at),
    kind: row.kind as LoginAttemptKind,
    success: Boolean(row.success),
    email: String(row.email ?? ""),
    ip: String(row.ip ?? ""),
    userAgent: String(row.user_agent ?? ""),
    reason: String(row.reason ?? ""),
  }));
}
