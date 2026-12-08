import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/server/cms/auth";
import { isSameOrigin } from "@/server/security/admin-auth";
import { isAdminGateEnabled } from "@/server/security/admin-gate";
import { listRecentLoginActivity } from "@/server/security/login-attempts";

const FRIENDLY_NAME = "HelaCode Admin";

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** Two-factor status, hidden-entrance status and recent sign-in activity. */
export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;

  const supabase = await createSupabaseServerClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const totp = factors?.totp?.[0] ?? null;

  return NextResponse.json({
    twoFactor: {
      enabled: Boolean(totp),
      factorId: totp?.id ?? null,
      enabledAt: totp?.updated_at ?? totp?.created_at ?? null,
    },
    hiddenEntrance: isAdminGateEnabled(),
    activity: await listRecentLoginActivity(25),
  });
}

/**
 * action "enroll": start setting up an authenticator app (returns QR code + secret).
 * action "verify": confirm the first code; the factor becomes active.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) return error("Invalid request.", 403);
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;

  let body: { action?: unknown; factorId?: unknown; code?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return error("Invalid request.");
  }

  const supabase = await createSupabaseServerClient();

  if (body.action === "enroll") {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    if (factors?.totp?.length) return error("Two-factor authentication is already enabled.");
    // Remove half-finished setups so a fresh QR code can be issued.
    for (const factor of factors?.all ?? []) {
      if (factor.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: FRIENDLY_NAME,
      issuer: "HelaCode",
    });
    if (enrollError || !data) {
      console.error("[admin-security] enroll failed", enrollError?.message);
      return error("Could not start two-factor setup. Check that TOTP MFA is enabled in Supabase Auth settings.", 500);
    }
    return NextResponse.json({ factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret });
  }

  if (body.action === "verify") {
    const factorId = typeof body.factorId === "string" ? body.factorId : "";
    const code = typeof body.code === "string" ? body.code.replace(/\s+/g, "") : "";
    if (!factorId || !/^\d{6}$/.test(code)) return error("Enter the 6-digit code from your authenticator app.");
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
    if (verifyError) return error("That code is not valid. Check the time on your phone and try again.", 401);
    return NextResponse.json({ ok: true });
  }

  return error("Unknown action.");
}

/** Turn two-factor off. A current code is required so a hijacked session cannot silently disable it. */
export async function DELETE(request: Request) {
  if (!isSameOrigin(request)) return error("Invalid request.", 403);
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;

  let body: { code?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return error("Invalid request.");
  }
  const code = typeof body.code === "string" ? body.code.replace(/\s+/g, "") : "";
  if (!/^\d{6}$/.test(code)) return error("Enter a current 6-digit code to turn two-factor off.");

  const supabase = await createSupabaseServerClient();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const factor = factors?.totp?.[0];
  if (!factor) return error("Two-factor authentication is not enabled.");

  const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
  if (verifyError) return error("That code is not valid.", 401);

  const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId: factor.id });
  if (unenrollError) return error("Could not turn two-factor off. Please try again.", 500);
  return NextResponse.json({ ok: true });
}
