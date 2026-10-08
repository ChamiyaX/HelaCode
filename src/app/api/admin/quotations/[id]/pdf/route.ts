import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import {
  buildQuotationPdf,
  quotationPdfResponse,
  toQuotationPdfInput,
} from "@/server/quotations/pdf-document";
import { getAdminQuotation } from "@/server/quotations/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const quote = await getAdminQuotation(id);
    if (!quote) return NextResponse.json({ error: "Quotation not found." }, { status: 404 });

    // PDF uses client-facing fields only — internalNote is never mapped.
    const buffer = await buildQuotationPdf(toQuotationPdfInput(quote));
    return quotationPdfResponse(buffer, quote.number, "attachment");
  } catch (error) {
    console.error("[admin-quotation-pdf]", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not build PDF." }, { status: 500 });
  }
}
