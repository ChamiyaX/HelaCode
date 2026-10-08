import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { createQuotation, listAdminQuotations, listClientProjectsForQuotes } from "@/server/quotations/store";
import type { QuotationContent, QuotationItemInput } from "@/lib/quotations/types";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("projects") === "1") {
      return NextResponse.json(await listClientProjectsForQuotes());
    }
    return NextResponse.json(await listAdminQuotations());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: { projectId?: string; content?: Partial<QuotationContent>; items?: QuotationItemInput[] };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid quotation payload." }, { status: 400 });
  }
  if (!body.projectId) return NextResponse.json({ error: "Choose a project." }, { status: 400 });
  try {
    const created = await createQuotation({
      projectId: body.projectId,
      content: body.content,
      items: body.items,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
