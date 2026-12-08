import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ADMIN_CLOCK_COOKIE, adminClockExpiresAt, isAdminClockValid } from "@/server/security/session-clock";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export function isAdminAuthConfigured() {
  return isSupabaseConfigured();
}

export async function getAdminSession() {
  if (!isSupabaseConfigured()) return null;
  const jar = await cookies();
  const clock = jar.get(ADMIN_CLOCK_COOKIE)?.value;
  if (!clock) return null;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  if (!isAdminClockValid(clock, user.id)) return null;

  // An enrolled authenticator app must have been used for this session.
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!aal || (aal.nextLevel === "aal2" && aal.currentLevel !== "aal2")) return null;

  const { data: admin } = await supabase
    .from("admin_users")
    .select("email")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!admin) return null;
  return {
    email: user.email ?? admin.email,
    userId: user.id,
    twoFactor: aal.currentLevel === "aal2",
    expiresAt: adminClockExpiresAt(clock, user.id),
  };
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true as const, session };
}
