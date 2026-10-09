import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isRateLimited } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { isServiceRoleConfigured, isSupabaseConfigured, getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import {
  ADMIN_CLOCK_COOKIE,
  adminClockCookieOptions,
  createAdminClockValue,
} from "@/server/security/session-clock";

export async function POST(request: Request) {
  const ip = requestClientIp(request);
  if (isRateLimited(`admin-login:${ip}`, 12, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Please wait a moment, then try again." }, { status: 429 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "Admin sign-in is unavailable." }, { status: 503 });
  }

  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const email = String(body.email ?? "").trim();
  const password = String(body.password ?? "");
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  }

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
  if (error || !data.user) {
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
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
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  let clock: string;
  try {
    clock = createAdminClockValue();
  } catch (error) {
    console.error("[admin-login]", error instanceof Error ? error.message : error);
    await supabase.auth.signOut();
    return NextResponse.json({ error: "Admin sign-in is unavailable." }, { status: 503 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_CLOCK_COOKIE, clock, adminClockCookieOptions);
  jar.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  return response;
}
