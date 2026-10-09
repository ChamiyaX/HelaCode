import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isRateLimitedReadonly, recordRateLimitHit } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { isServiceRoleConfigured, isSupabaseConfigured, getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import {
  ADMIN_CLOCK_COOKIE,
  adminClockCookieOptions,
  createAdminClockValue,
} from "@/server/security/session-clock";

const WINDOW_MS = 15 * 60 * 1000;
const NO_STORE = { "Cache-Control": "no-store" };
const INVALID = "Invalid email or password.";

function reply(body: Record<string, unknown>, status = 200, headers: Record<string, string> = {}) {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } });
}

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ error: "Invalid request." }, 403);

  const ip = requestClientIp(request);
  const ipKey = `admin-login-fail:ip:${ip}`;
  if (isRateLimitedReadonly(ipKey, 20, WINDOW_MS)) {
    return reply({ error: "Too many attempts. Please wait a few minutes and try again." }, 429, {
      "Retry-After": String(WINDOW_MS / 1000),
    });
  }

  if (!isSupabaseConfigured()) {
    return reply({ error: "Admin sign-in is unavailable." }, 503);
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return reply({ error: "Invalid request." }, 400);
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return reply({ error: "Email and password are required." }, 400);
  }
  if (email.length > 254 || password.length > 256) {
    return reply({ error: INVALID }, 401);
  }

  const accountKey = `admin-login-fail:acct:${ip}:${email}`;
  if (isRateLimitedReadonly(accountKey, 5, WINDOW_MS)) {
    return reply({ error: "Too many attempts. Please wait a few minutes and try again." }, 429, {
      "Retry-After": String(WINDOW_MS / 1000),
    });
  }

  const fail = (status: number, message: string) => {
    recordRateLimitHit(ipKey, WINDOW_MS);
    recordRateLimitHit(accountKey, WINDOW_MS);
    return reply({ error: message }, status);
  };

  const jar: Array<{ name: string; value: string; options?: Record<string, unknown> }> = [];

  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return jar.map(({ name, value }) => ({ name, value }));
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

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error && (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500)) {
    console.error("[admin-login] auth provider error", error.message);
    return reply({ error: "Sign-in is temporarily unavailable. Please try again shortly." }, 503);
  }
  if (error || !data.user) {
    return fail(401, INVALID);
  }

  let isAdmin = false;
  if (isServiceRoleConfigured()) {
    const service = createServiceClient();
    const { data: admin } = await service
      .from("admin_users")
      .select("id")
      .eq("user_id", data.user.id)
      .maybeSingle();
    isAdmin = Boolean(admin);
  } else {
    const { data: admin } = await supabase
      .from("admin_users")
      .select("id")
      .eq("user_id", data.user.id)
      .maybeSingle();
    isAdmin = Boolean(admin);
  }

  if (!isAdmin) {
    await supabase.auth.signOut();
    return fail(401, INVALID);
  }

  let clock: string;
  try {
    clock = createAdminClockValue();
  } catch (error) {
    console.error("[admin-login]", error instanceof Error ? error.message : error);
    await supabase.auth.signOut();
    return reply({ error: "Admin sign-in is unavailable." }, 503);
  }

  const response = NextResponse.json({ ok: true }, { headers: NO_STORE });
  response.cookies.set(ADMIN_CLOCK_COOKIE, clock, adminClockCookieOptions);
  jar.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  return response;
}
