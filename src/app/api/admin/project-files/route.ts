import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import {
  listAdminProjectFiles,
  listProjectsForFiles,
  uploadAdminProjectFile,
} from "@/server/files/store";
import type { FileVisibility } from "@/lib/files/types";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("projects") === "1") {
      return NextResponse.json(await listProjectsForFiles());
    }
    const projectId = url.searchParams.get("projectId") || undefined;
    return NextResponse.json(await listAdminProjectFiles(projectId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const form = await request.formData();
    const file = form.get("file");
    const projectId = String(form.get("projectId") ?? "");
    const category = String(form.get("category") ?? "");
    const visibility = String(form.get("visibility") ?? "client") as FileVisibility;
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Choose a file." }, { status: 400 });
    }
    const created = await uploadAdminProjectFile({ projectId, category, visibility, file });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
