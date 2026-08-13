import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { createDemo, listDemos } from "@/server/cms/repo";
import type { WebsiteDemo } from "@/types/content";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await listDemos());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: WebsiteDemo;
  try {
    body = (await request.json()) as WebsiteDemo;
  } catch {
    return NextResponse.json({ error: "Invalid demo payload." }, { status: 400 });
  }
  if (!body.name?.trim()) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  try {
    return NextResponse.json(await createDemo(body), { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
