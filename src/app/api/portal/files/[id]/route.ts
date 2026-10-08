import { NextResponse } from "next/server";
import { logAndPublicError } from "@/lib/security/public-error";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import { deletePortalProjectFile } from "@/server/files/store";

type Ctx = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, ctx: Ctx) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  const { id } = await ctx.params;
  try {
    await deletePortalProjectFile(id, auth.session.projectId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-file-delete", error, "Could not remove this file.") },
      { status: 400 },
    );
  }
}
