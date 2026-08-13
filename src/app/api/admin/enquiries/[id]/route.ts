import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getEnquiry, updateEnquiryStatus } from "@/server/cms/repo";
import { enquiryStatuses, type EnquiryStatus } from "@/types/cms";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  try {
    const enquiry = await getEnquiry(id);
    if (!enquiry) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    return NextResponse.json(enquiry);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await ctx.params;
  let body: { status?: EnquiryStatus };
  try {
    body = (await request.json()) as { status?: EnquiryStatus };
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  if (!body.status || !enquiryStatuses.includes(body.status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  try {
    const updated = await updateEnquiryStatus(id, body.status);
    if (!updated) return NextResponse.json({ error: "Enquiry not found." }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
