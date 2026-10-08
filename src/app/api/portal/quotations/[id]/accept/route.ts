import { NextResponse } from "next/server";
import { logAndPublicError } from "@/lib/security/public-error";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import { acceptPortalQuotation } from "@/server/quotations/store";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  const { id } = await ctx.params;

  let body: { agreed?: boolean };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
  if (!body.agreed) {
    return NextResponse.json(
      { ok: false, error: "Confirm that you have reviewed and agree to the quotation." },
      { status: 400 },
    );
  }

  try {
    const quotation = await acceptPortalQuotation(id, auth.session.projectId);
    return NextResponse.json({ ok: true, quotation });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: logAndPublicError("portal-quotation-accept", error, "Could not accept quotation.") },
      { status: 400 },
    );
  }
}
