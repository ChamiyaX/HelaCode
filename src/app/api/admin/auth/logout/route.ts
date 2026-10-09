import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ADMIN_CLOCK_COOKIE, adminClockCookieOptions } from "@/server/security/session-clock";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_CLOCK_COOKIE, "", { ...adminClockCookieOptions, maxAge: 0 });
  if (!isSupabaseConfigured()) return response;

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  return response;
}
