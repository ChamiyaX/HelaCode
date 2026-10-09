import { NextResponse } from "next/server";
import type { QuotationContent, QuotationItemInput, QuotationStatus } from "@/lib/quotations/types";
import { requireAdmin } from "@/server/cms/auth";
import { acceptQuotation, deleteQuotation, getAdminQuotation, sendQuotation, updateQuotation } from "@/server/quotations/store";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const quote = await getAdminQuotation(id);
    if (!quote) return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
    return NextResponse.json(quote);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  let body: { content?: QuotationContent; items?: QuotationItemInput[]; status?: QuotationStatus; action?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid quotation payload." }, { status: 400 });
  }

  try {
    if (body.action === "send") {
      return NextResponse.json(await sendQuotation(id));
    }
    if (body.action === "accept") {
      return NextResponse.json(await acceptQuotation(id));
    }
    if (!body.content || !body.items) {
      return NextResponse.json({ error: "Content and pricing items are required." }, { status: 400 });
    }
    return NextResponse.json(
      await updateQuotation(id, { content: body.content, items: body.items, status: body.status }),
    );
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    await deleteQuotation(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
