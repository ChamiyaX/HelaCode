import { NextResponse } from "next/server";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import { downloadProjectFile, downloadResponse } from "@/server/files/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  const { id } = await ctx.params;
  try {
    const payload = await downloadProjectFile({
      fileId: id,
      projectId: auth.session.projectId,
      portalOnly: true,
    });
    return downloadResponse(payload);
  } catch {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }
}
