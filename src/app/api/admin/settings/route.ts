import { NextResponse } from "next/server";
import { isAdminAuthConfigured, requireAdmin } from "@/server/cms/auth";
import { getSettings, saveSettings } from "@/server/cms/repo";
import { isServiceRoleConfigured } from "@/lib/supabase/env";
import type { CmsSettings } from "@/types/cms";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const settings = await getSettings();
    return NextResponse.json({
      settings,
      auth: {
        configured: isAdminAuthConfigured(),
        sessionEmail: gate.session.email,
        serviceRole: isServiceRoleConfigured(),
      },
      note: "Content is stored in Supabase. Public pages read published rows through RLS. Seed catalogs from this page if tables are empty.",
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: CmsSettings;
  try {
    body = (await request.json()) as CmsSettings;
  } catch {
    return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
  }
  try {
    return NextResponse.json(await saveSettings(String(body.studioEmail ?? "").trim()));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
