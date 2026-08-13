import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { duplicateProject } from "@/server/cms/repo";

type Ctx = { params: Promise<{ slug: string }> };

export async function POST(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { slug } = await ctx.params;
  try {
    const copy = await duplicateProject(slug);
    if (!copy) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json(copy, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
