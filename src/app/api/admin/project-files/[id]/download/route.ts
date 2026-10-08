import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { downloadProjectFile, downloadResponse } from "@/server/files/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const payload = await downloadProjectFile({ fileId: id });
    return downloadResponse(payload);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 404 });
  }
}
