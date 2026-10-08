import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { listAdminClientProjects } from "@/server/projects/store";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await listAdminClientProjects());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
