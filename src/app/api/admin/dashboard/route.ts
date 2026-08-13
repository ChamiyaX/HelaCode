import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getDashboard } from "@/server/cms/repo";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await getDashboard());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load dashboard." },
      { status: 500 },
    );
  }
}
