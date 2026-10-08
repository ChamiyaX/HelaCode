import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { listAdminClients } from "@/server/clients/store";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await listAdminClients());
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load clients." },
      { status: 500 },
    );
  }
}
