import { timingSafeEqual } from "crypto";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { portalRoute } from "@/lib/routes";
import { isSupabaseConfigured, isServiceRoleConfigured } from "@/lib/supabase/env";
import {
  clearPortalSessionCookie,
  phoneFingerprint,
  readPortalSession,
  type PortalSession,
} from "@/server/portal/session";
import {
  fetchPortalProjectRow,
  toPortalProjectView,
  type PortalProjectView,
} from "@/server/portal/project";

export type PortalAuthContext = {
  session: PortalSession;
  project: PortalProjectView;
};

/**
 * Re-validates the signed cookie against the live project row.
 * Ensures the client can only access the single project bound to the session.
 */
export async function resolvePortalAuth(): Promise<PortalAuthContext | null> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) return null;

  const session = await readPortalSession();
  if (!session) return null;

  const row = await fetchPortalProjectRow(session.projectId);
  if (!row) {
    await clearPortalSessionCookie();
    return null;
  }

  if (row.reference !== session.reference) {
    await clearPortalSessionCookie();
    return null;
  }

  if (!row.submitted_at || row.status === "onboarding") {
    await clearPortalSessionCookie();
    return null;
  }

  if (!safeFingerprintMatch(session.phoneFingerprint, row.phone_digits)) {
    await clearPortalSessionCookie();
    return null;
  }

  return {
    session,
    project: toPortalProjectView(row),
  };
}

function safeFingerprintMatch(expected: string, phoneDigits: string) {
  try {
    const actual = phoneFingerprint(phoneDigits);
    const a = Buffer.from(actual);
    const b = Buffer.from(expected);
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Server Components / layouts: redirect to login when the session is missing or invalid. */
export async function requirePortalAuth(): Promise<PortalAuthContext> {
  const auth = await resolvePortalAuth();
  if (!auth) redirect(portalRoute);
  return auth;
}

/** API routes: 401 JSON when the session is missing or invalid. */
export async function requirePortalApiAuth(): Promise<PortalAuthContext | NextResponse> {
  const auth = await resolvePortalAuth();
  if (!auth) {
    return NextResponse.json({ ok: false, error: "Sign in required." }, { status: 401 });
  }
  return auth;
}

export function isPortalAuthContext(
  value: PortalAuthContext | NextResponse,
): value is PortalAuthContext {
  return "session" in value && "project" in value;
}
