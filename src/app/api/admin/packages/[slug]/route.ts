import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { deletePackage, getPackageBySlug, updatePackage } from "@/server/cms/repo";
import type { WebsitePackage } from "@/types/content";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  try {
    const pkg = await getPackageBySlug(slug);
    if (!pkg) return NextResponse.json({ error: "Package not found." }, { status: 404 });
    return NextResponse.json(pkg);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  let body: WebsitePackage;
  try {
    body = (await request.json()) as WebsitePackage;
  } catch {
    return NextResponse.json({ error: "Invalid package payload." }, { status: 400 });
  }
  try {
    const updated = await updatePackage(slug, body);
    if (!updated) return NextResponse.json({ error: "Package not found." }, { status: 404 });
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
    const removed = await deletePackage(slug);
    if (!removed) return NextResponse.json({ error: "Package not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
