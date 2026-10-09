import { NextResponse } from "next/server";
import { isInvoicePaymentMethod, type InvoicePaymentInput } from "@/lib/invoices/types";
import { requireAdmin } from "@/server/cms/auth";
import { deleteInvoicePayment, recordInvoicePayment } from "@/server/invoices/store";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  let body: Partial<InvoicePaymentInput>;
  try {
    body = (await request.json()) as Partial<InvoicePaymentInput>;
  } catch {
    return NextResponse.json({ error: "Invalid payment payload." }, { status: 400 });
  }
  if (!body.paymentMethod || !isInvoicePaymentMethod(body.paymentMethod)) {
    return NextResponse.json({ error: "Choose a payment method." }, { status: 400 });
  }
  try {
    const updated = await recordInvoicePayment(id, {
      amount: Number(body.amount) || 0,
      paymentDate: String(body.paymentDate ?? ""),
      paymentMethod: body.paymentMethod,
      paymentReference: String(body.paymentReference ?? ""),
      notes: String(body.notes ?? ""),
    });
    return NextResponse.json(updated, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function DELETE(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  const paymentId = new URL(request.url).searchParams.get("paymentId") ?? "";
  if (!paymentId) return NextResponse.json({ error: "Choose a payment to delete." }, { status: 400 });
  try {
    return NextResponse.json(await deleteInvoicePayment(id, paymentId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
