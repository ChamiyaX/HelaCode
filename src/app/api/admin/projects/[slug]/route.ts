import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { deleteProject, getProjectBySlug, patchProject, updateProject } from "@/server/cms/repo";
import type { WebsiteProject } from "@/types/content";

type Ctx = { params: Promise<{ slug: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  try {
    const project = await getProjectBySlug(slug);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json(project);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  let body: WebsiteProject;
  try {
    body = (await request.json()) as WebsiteProject;
  } catch {
    return NextResponse.json({ error: "Invalid project payload." }, { status: 400 });
  }
  try {
    const updated = await updateProject(slug, body);
    if (!updated) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  let body: Partial<Pick<WebsiteProject, "published" | "featured" | "displayOrder">>;
  try {
    body = (await request.json()) as Partial<Pick<WebsiteProject, "published" | "featured" | "displayOrder">>;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  try {
    const updated = await patchProject(slug, body);
    if (!updated) return NextResponse.json({ error: "Project not found." }, { status: 404 });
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
    const removed = await deleteProject(slug);
    if (!removed) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
