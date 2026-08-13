import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { isServiceRoleConfigured, isSupabaseConfigured, getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart npm run dev.",
      },
      { status: 503 },
    );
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
    if (error?.code === "email_not_confirmed") {
      return NextResponse.json(
        {
          error: "This email is not confirmed. In Supabase: Authentication → Users → confirm the user.",
        },
        { status: 401 },
      );
    }
    return NextResponse.json(
      {
        error: error?.message && error.message !== "Invalid login credentials"
          ? error.message
          : "Invalid email or password.",
      },
      { status: 401 },
    );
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
    return NextResponse.json(
      {
        error:
          "This account is not an admin. In Supabase: Authentication → Users (create the user), then SQL: insert into admin_users (user_id, email) values ('USER_UUID', 'email@domain.com');",
      },
      { status: 403 },
    );
  }

  const response = NextResponse.json({ ok: true });
  jar.forEach(({ name, value, options }) => {
    response.cookies.set(name, value, options);
  });
  return response;
}
