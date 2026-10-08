import { NextResponse } from "next/server";
import type { PaymentInput } from "@/lib/payments/types";
import { requireAdmin } from "@/server/cms/auth";
import { createPayment, listAdminPayments, listProjectsForPayments } from "@/server/payments/store";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("projects") === "1") {
      return NextResponse.json(await listProjectsForPayments());
    }
    return NextResponse.json(await listAdminPayments());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: Partial<PaymentInput>;
  try {
    body = (await request.json()) as Partial<PaymentInput>;
  } catch {
    return NextResponse.json({ error: "Invalid payment payload." }, { status: 400 });
  }
  try {
    const created = await createPayment({
      projectId: String(body.projectId ?? ""),
      quotationId: body.quotationId ?? null,
      amount: Number(body.amount),
      paymentType: body.paymentType as PaymentInput["paymentType"],
      paymentMethod: body.paymentMethod as PaymentInput["paymentMethod"],
      paymentDate: body.paymentDate ?? null,
      status: body.status as PaymentInput["status"],
      note: body.note ?? "",
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
