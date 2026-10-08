import { NextResponse } from "next/server";
import { logAndPublicError } from "@/lib/security/public-error";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import { markQuotationViewed } from "@/server/quotations/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  const { id } = await ctx.params;
  try {
    const quote = await markQuotationViewed(id, auth.session.projectId);
    if (!quote) return NextResponse.json({ ok: false, error: "Quotation not found." }, { status: 404 });
    return NextResponse.json({ ok: true, quotation: quote });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: logAndPublicError("portal-quotation", error, "Could not load quotation.") },
      { status: 500 },
    );
  }
}
