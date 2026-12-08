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
import {
  LOGIN_WINDOW_MS,
  isPasswordLoginLocked,
  recordLoginAttempt,
} from "@/server/security/login-attempts";

const INVALID = "Invalid email or password.";
const TOO_MANY = "Too many attempts. Please wait a few minutes and try again.";
const RETRY_AFTER = { "Retry-After": String(LOGIN_WINDOW_MS / 1000) };

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return jsonReply({ error: "Invalid request." }, 403);

  const ip = requestClientIp(request);
  const userAgent = request.headers.get("user-agent") ?? "";

  if (await isPasswordLoginLocked(ip)) {
    return jsonReply({ error: TOO_MANY }, 429, RETRY_AFTER);
  }

  if (!isSupabaseConfigured()) {
    return jsonReply({ error: "Admin sign-in is unavailable." }, 503);
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = (await request.json()) as { email?: unknown; password?: unknown };
  } catch {
    return jsonReply({ error: "Invalid request." }, 400);
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return jsonReply({ error: "Email and password are required." }, 400);
  }
  if (email.length > 254 || password.length > 256) {
    return jsonReply({ error: INVALID }, 401);
  }

  if (await isPasswordLoginLocked(ip, email)) {
    after(() => sendAdminSecurityTelegram({ event: "locked_out", email, ip, userAgent }));
    return jsonReply({ error: TOO_MANY }, 429, RETRY_AFTER);
  }

  const fail = async (reason: string) => {
    await recordLoginAttempt({ kind: "password", success: false, email, ip, userAgent, reason });
    return jsonReply({ error: INVALID }, 401);
  };

  const { supabase, jar } = createAuthRouteClient(request, { withRequestCookies: false });

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error && (error.name === "AuthRetryableFetchError" || (error.status ?? 0) >= 500)) {
    console.error("[admin-login] auth provider error", error.message);
    return jsonReply({ error: "Sign-in is temporarily unavailable. Please try again shortly." }, 503);
  }
  if (error || !data.user) return fail("bad_credentials");

  if (!(await isAdminUser(supabase, data.user.id))) {
    await supabase.auth.signOut();
    return fail("not_admin");
  }

  const mfa = await getMfaState(supabase);
  if (mfa.error) {
    await supabase.auth.signOut();
    return jsonReply({ error: "Sign-in is temporarily unavailable. Please try again shortly." }, 503);
  }

  await recordLoginAttempt({
    kind: "password",
    success: true,
    email,
    ip,
    userAgent,
    reason: mfa.enrolled ? "awaiting_2fa" : "",
  });

  // Password is right but an authenticator app is enrolled: the session stays at
  // aal1 (no admin clock, and is_admin() refuses it in the database) until the code is verified.
  if (mfa.enrolled) {
    return applyJar(jsonReply({ ok: true, mfaRequired: true }), jar);
  }

  const response = jsonReply({ ok: true, mfaRequired: false });
  try {
    setAdminClock(response, data.user.id);
  } catch (clockError) {
    console.error("[admin-login]", clockError instanceof Error ? clockError.message : clockError);
    await supabase.auth.signOut();
    return jsonReply({ error: "Admin sign-in is unavailable." }, 503);
  }
  after(() => sendAdminSecurityTelegram({ event: "signed_in", email, ip, userAgent, twoFactor: false }));
  return applyJar(response, jar);
}
