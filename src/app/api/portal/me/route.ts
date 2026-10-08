import { NextResponse } from "next/server";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";

/** Returns the signed-in project only. Never a list. Never admin fields. */
export async function GET() {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  return NextResponse.json({ ok: true, project: auth.project });
}
