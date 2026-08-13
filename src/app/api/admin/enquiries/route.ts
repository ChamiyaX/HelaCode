import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { listEnquiries } from "@/server/cms/repo";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await listEnquiries());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
