import { after } from "next/server";
import { sendAdminSecurityTelegram } from "@/lib/telegram";
import { requestClientIp } from "@/lib/security/client-ip";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  applyJar,
  createAuthRouteClient,
  getMfaState,
  isAdminUser,
  isSameOrigin,
  jsonReply,
  setAdminClock,
} from "@/server/security/admin-auth";
import { LOGIN_WINDOW_MS, isMfaLocked, recordLoginAttempt } from "@/server/security/login-attempts";

/**
 * Second sign-in step: verifies the 6-digit authenticator code for a session
 * that has already passed the password step, then issues the admin session clock.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonReply({ error: "Invalid request." }, 403);
  if (!isSupabaseConfigured()) return jsonReply({ error: "Admin sign-in is unavailable." }, 503);

  const ip = requestClientIp(request);
  const userAgent = request.headers.get("user-agent") ?? "";

  let body: { code?: unknown };
  try {
    body = (await request.json()) as { code?: unknown };
  } catch {
    return jsonReply({ error: "Invalid request." }, 400);
  }
  const code = typeof body.code === "string" ? body.code.replace(/\s+/g, "") : "";
  if (!/^\d{6}$/.test(code)) {
    return jsonReply({ error: "Enter the 6-digit code from your authenticator app." }, 400);
  }

  const { supabase, jar } = createAuthRouteClient(request);
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !(await isAdminUser(supabase, user.id))) {
    return jsonReply({ error: "Your sign-in expired. Please start again.", restart: true }, 401);
  }
  const email = (user.email ?? "").toLowerCase();

  if (await isMfaLocked(email)) {
    await supabase.auth.signOut();
    after(() => sendAdminSecurityTelegram({ event: "locked_out", email, ip, userAgent }));
    return applyJar(
      jsonReply({ error: "Too many wrong codes. Please wait a few minutes and sign in again.", restart: true }, 429, {
        "Retry-After": String(LOGIN_WINDOW_MS / 1000),
      }),
      jar,
    );
  }

  const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.[0];
  if (factorsError || !factor) {
    return jsonReply({ error: "Two-factor authentication is not set up for this account.", restart: true }, 400);
  }

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (error) {
    await recordLoginAttempt({ kind: "mfa", success: false, email, ip, userAgent, reason: "bad_code" });
    return applyJar(jsonReply({ error: "That code is not valid. Check your authenticator app and try again." }, 401), jar);
  }

  const mfa = await getMfaState(supabase);
  if (!mfa.satisfied) {
    return applyJar(jsonReply({ error: "Two-factor verification failed. Please try again." }, 401), jar);
  }

  await recordLoginAttempt({ kind: "mfa", success: true, email, ip, userAgent });
  const response = jsonReply({ ok: true });
  try {
    setAdminClock(response, user.id);
  } catch (clockError) {
    console.error("[admin-mfa]", clockError instanceof Error ? clockError.message : clockError);
    return jsonReply({ error: "Admin sign-in is unavailable." }, 503);
  }
  after(() => sendAdminSecurityTelegram({ event: "signed_in", email, ip, userAgent, twoFactor: true }));
  return applyJar(response, jar);
}
