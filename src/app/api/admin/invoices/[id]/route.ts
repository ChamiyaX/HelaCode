import { NextResponse } from "next/server";
import type { InvoiceDraftInput } from "@/lib/invoices/types";
import { requireAdmin } from "@/server/cms/auth";
import { cancelInvoice, deleteInvoice, getAdminInvoice, issueInvoice, updateDraftInvoice } from "@/server/invoices/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const invoice = await getAdminInvoice(id);
    if (!invoice) return NextResponse.json({ error: "Invoice not found." }, { status: 404 });
    return NextResponse.json(invoice);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  let body: { action?: string; draft?: InvoiceDraftInput };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid invoice payload." }, { status: 400 });
  }
  try {
    if (body.action === "issue") return NextResponse.json(await issueInvoice(id));
    if (body.action === "cancel") return NextResponse.json(await cancelInvoice(id));
    if (body.action === "save" && body.draft) return NextResponse.json(await updateDraftInvoice(id, body.draft));
    return NextResponse.json({ error: "Unknown invoice action." }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    return NextResponse.json({ ok: true, ...(await deleteInvoice(id)) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
