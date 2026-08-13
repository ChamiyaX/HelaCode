import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { deleteDemo, getDemoBySlug, updateDemo } from "@/server/cms/repo";
import type { WebsiteDemo } from "@/types/content";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  try {
    const demo = await getDemoBySlug(slug);
    if (!demo) return NextResponse.json({ error: "Demo not found." }, { status: 404 });
    return NextResponse.json(demo);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  let body: WebsiteDemo;
  try {
    body = (await request.json()) as WebsiteDemo;
  } catch {
    return NextResponse.json({ error: "Invalid demo payload." }, { status: 400 });
  }
  try {
    const updated = await updateDemo(slug, body);
    if (!updated) return NextResponse.json({ error: "Demo not found." }, { status: 404 });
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
    const removed = await deleteDemo(slug);
    if (!removed) return NextResponse.json({ error: "Demo not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
