import { NextResponse } from "next/server";
import { isInvoiceType, type InvoiceDraftInput } from "@/lib/invoices/types";
import { requireAdmin } from "@/server/cms/auth";
import { createCustomInvoice, createProjectInvoice, listAdminInvoices, listInvoiceOptions } from "@/server/invoices/store";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("options") === "1") {
      return NextResponse.json(await listInvoiceOptions());
    }
    return NextResponse.json(await listAdminInvoices());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: { invoiceType?: string; projectId?: string; draft?: InvoiceDraftInput };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid invoice payload." }, { status: 400 });
  }
  if (!body.invoiceType || !isInvoiceType(body.invoiceType)) {
    return NextResponse.json({ error: "Choose an invoice type." }, { status: 400 });
  }
  try {
    const created =
      body.invoiceType === "project"
        ? await createProjectInvoice(String(body.projectId ?? ""))
        : await createCustomInvoice({ ...(body.draft as InvoiceDraftInput), invoiceType: "custom" });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
