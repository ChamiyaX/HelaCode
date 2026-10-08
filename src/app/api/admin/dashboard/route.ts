import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getOpsDashboard } from "@/server/admin/dashboard";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await getOpsDashboard());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load dashboard." },
      { status: 500 },
    );
  }
}
