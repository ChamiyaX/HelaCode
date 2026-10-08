import { NextResponse } from "next/server";
import { isRateLimitedReadonly, recordRateLimitHit } from "@/lib/rate-limit";
import { requestClientIp } from "@/lib/security/client-ip";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import { createServiceClient } from "@/lib/supabase/service";
import { portalAccessCodeMatches } from "@/server/portal/access-code";
import {
  isProjectReference,
  normalizeProjectReference,
} from "@/server/portal/login";
import {
  isPortalSessionSecretConfigured,
  phoneFingerprint,
  setPortalSessionCookie,
} from "@/server/portal/session";

/** Same message for missing project, wrong reference, wrong code, and draft briefs. */
const genericError = "Invalid reference or access code.";
const WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: Request) {
  const ip = requestClientIp(request);
  if (isRateLimitedReadonly(`portal-login-ip:${ip}`, 30, WINDOW_MS)) {
    return NextResponse.json({ ok: false, error: "Please wait a moment, then try again." }, { status: 429 });
  }

  if (!isSupabaseConfigured() || !isServiceRoleConfigured() || !isPortalSessionSecretConfigured()) {
    console.error(
      "[portal-login] Portal unavailable: configure Supabase, SUPABASE_SERVICE_ROLE_KEY, and PORTAL_SESSION_SECRET (≥32 chars).",
    );
    return NextResponse.json(
      { ok: false, error: "The client portal is temporarily unavailable. Please try again later." },
      { status: 503 },
    );
  }

  let body: { reference?: string; accessCode?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: genericError }, { status: 400 });
  }

  const reference = normalizeProjectReference(body.reference ?? "");
  const accessCode = typeof body.accessCode === "string" ? body.accessCode : "";
  if (!isProjectReference(reference) || !accessCode.trim()) {
    recordRateLimitHit(`portal-login-ip:${ip}`, WINDOW_MS);
    return NextResponse.json({ ok: false, error: genericError }, { status: 400 });
  }

  const failKey = `portal-login-fail:${ip}:${reference}`;
  if (isRateLimitedReadonly(failKey, 8, WINDOW_MS)) {
    return NextResponse.json({ ok: false, error: "Please wait a moment, then try again." }, { status: 429 });
  }

  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase
      .from("client_projects")
      .select("id, reference, phone_digits, submitted_at, status, portal_access_code_hash")
      .eq("reference", reference)
      .maybeSingle();

    if (error || !data) {
      recordRateLimitHit(failKey, WINDOW_MS);
      recordRateLimitHit(`portal-login-ip:${ip}`, WINDOW_MS);
      return NextResponse.json({ ok: false, error: genericError }, { status: 401 });
    }

    if (!data.submitted_at || data.status === "onboarding") {
      recordRateLimitHit(failKey, WINDOW_MS);
      recordRateLimitHit(`portal-login-ip:${ip}`, WINDOW_MS);
      return NextResponse.json({ ok: false, error: genericError }, { status: 401 });
    }

    const storedHash = String(data.portal_access_code_hash ?? "");
    if (!portalAccessCodeMatches(storedHash, accessCode)) {
      recordRateLimitHit(failKey, WINDOW_MS);
      recordRateLimitHit(`portal-login-ip:${ip}`, WINDOW_MS);
      return NextResponse.json({ ok: false, error: genericError }, { status: 401 });
    }

    const digits = (data.phone_digits as string) || "0000000000";
    await setPortalSessionCookie({
      projectId: data.id as string,
      reference: data.reference as string,
      phoneFingerprint: phoneFingerprint(digits),
    });

    return NextResponse.json({
      ok: true,
      reference: data.reference as string,
    });
  } catch (error) {
    console.error("[portal-login]", error instanceof Error ? error.message : error);
    recordRateLimitHit(`portal-login-ip:${ip}`, WINDOW_MS);
    return NextResponse.json({ ok: false, error: genericError }, { status: 500 });
  }
}
