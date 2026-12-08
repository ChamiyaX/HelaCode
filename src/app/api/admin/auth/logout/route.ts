import { isSupabaseConfigured } from "@/lib/supabase/env";
import { applyJar, createAuthRouteClient, isSameOrigin, jsonReply } from "@/server/security/admin-auth";
import { ADMIN_CLOCK_COOKIE, adminClockCookieOptions } from "@/server/security/session-clock";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonReply({ error: "Invalid request." }, 403);

  const response = jsonReply({ ok: true });
  response.cookies.set(ADMIN_CLOCK_COOKIE, "", { ...adminClockCookieOptions, maxAge: 0 });
  if (!isSupabaseConfigured()) return response;

  const { supabase, jar } = createAuthRouteClient(request);
  await supabase.auth.signOut();
  return applyJar(response, jar);
}
