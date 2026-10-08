import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { reissuePortalAccessCode } from "@/server/portal/reissue-access";

type Params = { params: Promise<{ id: string }> };

/**
 * Admin-only: generate a new portal access code for a submitted project.
 * Returns the plain code once — store it securely when sharing with the client.
 */
export async function POST(_request: Request, { params }: Params) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await params;
  try {
    const result = await reissuePortalAccessCode(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not reissue access code." },
      { status: 400 },
    );
  }
}
