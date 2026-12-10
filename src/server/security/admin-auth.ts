import "server-only";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAnonKey, getSupabaseUrl, isServiceRoleConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import { ADMIN_CLOCK_COOKIE, adminClockCookieOptions, createAdminClockValue } from "@/server/security/session-clock";

export const NO_STORE = { "Cache-Control": "no-store" };

export function jsonReply(body: Record<string, unknown>, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

/** Rejects cross-site POSTs. A missing Origin header (same-origin GET, curl) is allowed. */
export function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export type CookieJar = Array<{ name: string; value: string; options?: Record<string, unknown> }>;

function parseCookieHeader(header: string | null) {
  if (!header) return [] as Array<{ name: string; value: string }>;
  return header
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => {
      const index = part.indexOf("=");
      const name = index >= 0 ? part.slice(0, index) : part;
      const raw = index >= 0 ? part.slice(index + 1) : "";
      let value = raw;
      try {
        value = decodeURIComponent(raw);
      } catch {
        value = raw;
      }
      return { name, value };
    });
}

/**
 * Supabase client for an auth route handler. Cookies Supabase sets are
 * collected in `jar` and copied onto whichever response the route returns.
 * Pass `withRequestCookies: false` to start from a clean session (sign-in).
 */
export function createAuthRouteClient(request: Request, { withRequestCookies = true } = {}) {
  const jar: CookieJar = [];
  const incoming = withRequestCookies ? parseCookieHeader(request.headers.get("cookie")) : [];
  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        const merged = new Map(incoming.map((cookie) => [cookie.name, cookie.value]));
        jar.forEach(({ name, value }) => merged.set(name, value));
        return [...merged].map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          const index = jar.findIndex((item) => item.name === name);
          const next = { name, value, options };
          if (index >= 0) jar[index] = next;
          else jar.push(next);
        });
      },
    },
  });
  return { supabase, jar };
}

export function applyJar(response: NextResponse, jar: CookieJar) {
  jar.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
  return response;
}

export async function isAdminUser(supabase: SupabaseClient, userId: string) {
  const client = isServiceRoleConfigured() ? createServiceClient() : supabase;
  const { data } = await client.from("admin_users").select("id").eq("user_id", userId).maybeSingle();
  return Boolean(data);
}

/**
 * Two-factor state for the current Supabase session.
 * `enrolled`: the user has a verified authenticator app.
 * `satisfied`: this session has passed the two-factor check (or none is needed).
 */
export async function getMfaState(supabase: SupabaseClient) {
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error || !data) return { enrolled: false, satisfied: false, error: true as const };
  const enrolled = data.nextLevel === "aal2";
  const satisfied = !enrolled || data.currentLevel === "aal2";
  return { enrolled, satisfied, error: false as const };
}

/** Issues the admin session clock (renewed on use, ends on sign-out) once every sign-in step has passed. */
export function setAdminClock(response: NextResponse, userId: string) {
  response.cookies.set(ADMIN_CLOCK_COOKIE, createAdminClockValue(userId), adminClockCookieOptions);
  return response;
}
