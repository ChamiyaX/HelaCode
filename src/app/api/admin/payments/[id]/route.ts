import { NextResponse } from "next/server";
import type { PaymentInput } from "@/lib/payments/types";
import { requireAdmin } from "@/server/cms/auth";
import { deletePayment, getAdminPayment, updatePayment } from "@/server/payments/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const payment = await getAdminPayment(id);
    if (!payment) return NextResponse.json({ error: "Payment not found." }, { status: 404 });
    return NextResponse.json(payment);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  let body: Partial<PaymentInput>;
  try {
    body = (await request.json()) as Partial<PaymentInput>;
  } catch {
    return NextResponse.json({ error: "Invalid payment payload." }, { status: 400 });
  }
  try {
    const updated = await updatePayment(id, {
      amount: Number(body.amount),
      paymentType: body.paymentType as PaymentInput["paymentType"],
      paymentMethod: body.paymentMethod as PaymentInput["paymentMethod"],
      paymentDate: body.paymentDate ?? null,
      status: body.status as PaymentInput["status"],
      note: body.note ?? "",
      quotationId: body.quotationId,
    });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    await deletePayment(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
