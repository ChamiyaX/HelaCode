import { NextResponse } from "next/server";
import { isRateLimited } from "@/lib/rate-limit";
import { logAndPublicError } from "@/lib/security/public-error";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import { requestQuotationChanges } from "@/server/quotations/store";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  if (isRateLimited(`portal-quote-changes:${auth.session.projectId}`, 20, 60 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Please wait before sending another change request." }, { status: 429 });
  }
  const { id } = await ctx.params;

  let body: { message?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  try {
    const quotation = await requestQuotationChanges(id, auth.session.projectId, String(body.message ?? ""));
    return NextResponse.json({ ok: true, quotation });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: logAndPublicError("portal-quote-changes", error, "Could not save change request.") },
      { status: 400 },
    );
  }
}
