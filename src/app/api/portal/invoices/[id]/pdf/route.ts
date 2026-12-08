import { NextResponse } from "next/server";
import { buildInvoicePdf, invoicePdfResponse } from "@/server/invoices/pdf-document";
import { getPortalInvoice } from "@/server/invoices/store";
import { resolvePortalAuth } from "@/server/portal/auth";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: Request, ctx: Ctx) {
  const auth = await resolvePortalAuth();
  if (!auth) return NextResponse.json({ error: "Sign in to view this invoice." }, { status: 401 });
  const { id } = await ctx.params;
  try {
    const invoice = await getPortalInvoice(auth.session.projectId, id);
    if (!invoice) return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    const buffer = await buildInvoicePdf(invoice);
    return invoicePdfResponse(buffer, invoice.number, { inline: new URL(request.url).searchParams.get("view") === "1" });
  } catch (error) {
    console.error("[portal-invoice-pdf]", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not build PDF." }, { status: 500 });
  }
}
