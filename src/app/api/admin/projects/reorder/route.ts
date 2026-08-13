import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { reorderProjects } from "@/server/cms/repo";

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: { slugs?: string[] };
  try {
    body = (await request.json()) as { slugs?: string[] };
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  if (!Array.isArray(body.slugs) || body.slugs.length === 0) {
    return NextResponse.json({ error: "Provide an ordered list of slugs." }, { status: 400 });
  }
  try {
    return NextResponse.json(await reorderProjects(body.slugs));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
