import { NextResponse } from "next/server";
import { getAdminSession, isAdminAuthConfigured } from "@/server/cms/auth";

export async function GET() {
  const session = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(session),
    email: session?.email ?? null,
    configured: isAdminAuthConfigured(),
  });
}
