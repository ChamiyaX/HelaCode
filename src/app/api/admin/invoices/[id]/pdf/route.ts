import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { buildInvoicePdf, invoicePdfResponse } from "@/server/invoices/pdf-document";
import { getAdminInvoice } from "@/server/invoices/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const invoice = await getAdminInvoice(id);
    if (!invoice) return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    const buffer = await buildInvoicePdf(invoice);
    return invoicePdfResponse(buffer, invoice.number, { inline: new URL(request.url).searchParams.get("view") === "1" });
  } catch (error) {
    console.error("[admin-invoice-pdf]", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not build PDF." }, { status: 500 });
  }
}
