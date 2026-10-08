import { NextResponse } from "next/server";
import { clearPortalSessionCookie } from "@/server/portal/session";

export async function POST() {
  await clearPortalSessionCookie();
  return NextResponse.json({ ok: true });
}
