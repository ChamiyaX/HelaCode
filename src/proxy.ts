import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isPublicAdminPath } from "@/server/cms/session";
import {
  ADMIN_ENTRY_PREFIX,
  ADMIN_GATE_COOKIE,
  adminEntryKeyMatches,
  adminGateCookieOptions,
  createAdminGateValue,
  isAdminGateEnabled,
  isAdminGateOpen,
} from "@/server/security/admin-gate";
import {
  ADMIN_CLOCK_COOKIE,
  adminClockCookieOptions,
  createAdminClockValue,
  isAdminClockValid,
} from "@/server/security/session-clock";
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "@/lib/supabase/env";

const HIDDEN_HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

/**
 * Answers exactly like a URL that does not exist (same page, same headers),
 * so the admin area cannot be discovered. API paths get the same HTML 404 as
 * any unknown /api URL.
 */
function notFound(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/_not-found";
  url.search = "";
  // Same Cache-Control as a real 404, and never cacheable by a CDN: a cached 404
  // would otherwise also be served to the owner who holds the gate cookie.
  return NextResponse.rewrite(url, {
    status: 404,
    headers: { "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate" },
  });
}

function withHiddenHeaders(response: NextResponse) {
  Object.entries(HIDDEN_HEADERS).forEach(([key, value]) => response.headers.set(key, value));
  return response;
}

function handleEntry(request: NextRequest) {
  let key = "";
  try {
    key = decodeURIComponent(request.nextUrl.pathname.slice(ADMIN_ENTRY_PREFIX.length));
  } catch {
    return notFound(request);
  }
  if (request.method !== "GET" || !adminEntryKeyMatches(key)) return notFound(request);

  let gate: string;
  try {
    gate = createAdminGateValue();
  } catch (error) {
    console.error("[admin-gate]", error instanceof Error ? error.message : error);
    return notFound(request);
  }
  const login = request.nextUrl.clone();
  login.pathname = "/admin/login";
  login.search = "";
  const response = withHiddenHeaders(NextResponse.redirect(login));
  // The secret URL must not leak to the next page through Referer.
  response.headers.set("Referrer-Policy", "no-referrer");
  response.cookies.set(ADMIN_GATE_COOKIE, gate, adminGateCookieOptions);
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith(ADMIN_ENTRY_PREFIX)) return handleEntry(request);

  const gateOpen = isAdminGateOpen(request.cookies.get(ADMIN_GATE_COOKIE)?.value);

  if (isPublicAdminPath(pathname)) {
    return gateOpen ? withHiddenHeaders(NextResponse.next()) : notFound(request);
  }

  // No gate cookie and no Supabase session cookie: nothing to check, answer 404 straight away.
  const hasSessionCookie = request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-"));
  if (!gateOpen && !hasSessionCookie) return notFound(request);

  if (!isSupabaseConfigured()) {
    if (!gateOpen) return notFound(request);
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503, headers: HIDDEN_HEADERS });
    }
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.searchParams.set("next", pathname);
    return withHiddenHeaders(NextResponse.redirect(login));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const { data } = await supabase.from("admin_users").select("id").eq("user_id", user.id).maybeSingle();
    isAdmin = Boolean(data);
  }

  const withinSessionWindow = isAdmin && isAdminClockValid(request.cookies.get(ADMIN_CLOCK_COOKIE)?.value, user?.id);

  let twoFactorOk = false;
  if (withinSessionWindow) {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    twoFactorOk = Boolean(aal) && !(aal!.nextLevel === "aal2" && aal!.currentLevel !== "aal2");
  }

  if (isAdmin && withinSessionWindow && twoFactorOk) {
    // Stay signed in while in use: renew the admin session (sliding 30 days).
    try {
      response.cookies.set(ADMIN_CLOCK_COOKIE, createAdminClockValue(user!.id), adminClockCookieOptions);
    } catch {
      // Secret missing: the existing clock cookie stays as it is.
    }
    // A signed-in admin keeps this device's entrance open (sliding 30 days).
    if (isAdminGateEnabled()) {
      try {
        response.cookies.set(ADMIN_GATE_COOKIE, createAdminGateValue(), adminGateCookieOptions);
      } catch {
        // Secret missing: the existing gate cookie (if any) simply ages out.
      }
    }
    return withHiddenHeaders(response);
  }

  if (isAdmin) {
    await supabase.auth.signOut();
  }

  let denied: NextResponse;
  if (!gateOpen) {
    denied = notFound(request);
  } else if (pathname.startsWith("/api/admin")) {
    denied = NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: HIDDEN_HEADERS });
  } else {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.search = "";
    login.searchParams.set("next", pathname);
    denied = withHiddenHeaders(NextResponse.redirect(login));
  }
  response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie));
  denied.cookies.set(ADMIN_CLOCK_COOKIE, "", { ...adminClockCookieOptions, maxAge: 0 });
  return denied;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
