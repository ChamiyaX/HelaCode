import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getAdminClientProject, updateAdminClientProject } from "@/server/projects/store";
import type { AdminProjectUpdateInput } from "@/lib/projects/types";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await params;
  try {
    const project = await getAdminClientProject(id);
    if (!project) return NextResponse.json({ error: "Project not found." }, { status: 404 });
    return NextResponse.json(project);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PATCH(request: Request, { params }: Params) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { id } = await params;
  let body: AdminProjectUpdateInput;
  try {
    body = (await request.json()) as AdminProjectUpdateInput;
  } catch {
    return NextResponse.json({ error: "Invalid payload." }, { status: 400 });
  }
  try {
    const updated = await updateAdminClientProject(id, body);
    return NextResponse.json(updated);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
