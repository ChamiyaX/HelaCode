import { NextResponse } from "next/server";
import { readPortalSession } from "@/server/portal/session";

export const dynamic = "force-dynamic";

/** Cookie-only check (no database) so the client can show when the session ends. */
export async function GET() {
  const session = await readPortalSession();
  return NextResponse.json(
    { authenticated: Boolean(session), expiresAt: session ? session.exp * 1000 : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
