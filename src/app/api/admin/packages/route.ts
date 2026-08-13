import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { createPackage, listPackages } from "@/server/cms/repo";
import type { WebsitePackage } from "@/types/content";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await listPackages());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: WebsitePackage;
  try {
    body = (await request.json()) as WebsitePackage;
  } catch {
    return NextResponse.json({ error: "Invalid package payload." }, { status: 400 });
  }
  if (!body.name?.trim()) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  try {
    return NextResponse.json(await createPackage(body), { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
