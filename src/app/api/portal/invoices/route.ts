import { NextResponse } from "next/server";
import { listPortalInvoices } from "@/server/invoices/store";
import { resolvePortalAuth } from "@/server/portal/auth";

export async function GET() {
  const auth = await resolvePortalAuth();
  if (!auth) return NextResponse.json({ error: "Sign in to view invoices." }, { status: 401 });
  try {
    return NextResponse.json(await listPortalInvoices(auth.session.projectId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
