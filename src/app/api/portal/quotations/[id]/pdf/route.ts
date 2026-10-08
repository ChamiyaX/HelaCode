import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import {
  buildQuotationPdf,
  quotationPdfResponse,
  toQuotationPdfInput,
} from "@/server/quotations/pdf-document";
import { getPortalQuotation } from "@/server/quotations/store";
import { logAndPublicError } from "@/lib/security/public-error";
import { NextResponse } from "next/server";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  const { id } = await ctx.params;
  try {
    const quote = await getPortalQuotation(id, auth.session.projectId);
    if (!quote) return NextResponse.json({ error: "Quotation not found." }, { status: 404 });

    const buffer = await buildQuotationPdf(toQuotationPdfInput(quote));
    return quotationPdfResponse(buffer, quote.number, "attachment");
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-quotation-pdf", error, "Could not build PDF.") },
      { status: 500 },
    );
  }
}
