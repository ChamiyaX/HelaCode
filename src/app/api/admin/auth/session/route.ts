import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getAdminSession, isAdminAuthConfigured } from "@/server/cms/auth";
import { ADMIN_CLOCK_COOKIE, adminClockExpiresAt } from "@/server/security/session-clock";

export async function GET() {
  const session = await getAdminSession();
  const jar = await cookies();
  return NextResponse.json({
    authenticated: Boolean(session),
    email: session?.email ?? null,
    configured: isAdminAuthConfigured(),
    expiresAt: session ? adminClockExpiresAt(jar.get(ADMIN_CLOCK_COOKIE)?.value) : null,
  });
}
