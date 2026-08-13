import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { createProject, listProjects } from "@/server/cms/repo";
import type { WebsiteProject } from "@/types/content";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await listProjects());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: WebsiteProject;
  try {
    body = (await request.json()) as WebsiteProject;
  } catch {
    return NextResponse.json({ error: "Invalid project payload." }, { status: 400 });
  }
  if (!body.title?.trim()) return NextResponse.json({ error: "Title is required." }, { status: 400 });
  try {
    return NextResponse.json(await createProject(body), { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
