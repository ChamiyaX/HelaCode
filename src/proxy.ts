import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isPublicAdminPath } from "@/server/cms/session";
import { ADMIN_CLOCK_COOKIE, adminClockCookieOptions, isAdminClockValid } from "@/server/security/session-clock";
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isPublicAdminPath(pathname)) {
    return NextResponse.next();
  }

  if (!isSupabaseConfigured()) {
    if (pathname.startsWith("/api/admin")) {
      return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
    }
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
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
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isAdmin = false;
  if (user) {
    const { data } = await supabase.from("admin_users").select("id").eq("user_id", user.id).maybeSingle();
    isAdmin = Boolean(data);
  }

  const withinSessionWindow = isAdminClockValid(request.cookies.get(ADMIN_CLOCK_COOKIE)?.value);
  if (isAdmin && withinSessionWindow) return response;

  if (isAdmin) {
    await supabase.auth.signOut();
  }

  let denied: NextResponse;
  if (pathname.startsWith("/api/admin")) {
    denied = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  } else {
    const login = request.nextUrl.clone();
    login.pathname = "/admin/login";
    login.searchParams.set("next", pathname);
    denied = NextResponse.redirect(login);
  }
  response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie));
  denied.cookies.set(ADMIN_CLOCK_COOKIE, "", { ...adminClockCookieOptions, maxAge: 0 });
  return denied;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
