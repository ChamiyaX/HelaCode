import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { deleteService, getServiceBySlug, updateService } from "@/server/cms/repo";
import type { StudioService } from "@/types/content";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  try {
    const service = await getServiceBySlug(slug);
    if (!service) return NextResponse.json({ error: "Service not found." }, { status: 404 });
    return NextResponse.json(service);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  let body: StudioService;
  try {
    body = (await request.json()) as StudioService;
  } catch {
    return NextResponse.json({ error: "Invalid service payload." }, { status: 400 });
  }
  try {
    const updated = await updateService(slug, body);
    if (!updated) return NextResponse.json({ error: "Service not found." }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  try {
    const removed = await deleteService(slug);
    if (!removed) return NextResponse.json({ error: "Service not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
