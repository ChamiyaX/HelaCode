import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getAbout, saveAbout } from "@/server/cms/repo";
import type { AboutContent } from "@/types/cms";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await getAbout());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: AboutContent;
  try {
    body = (await request.json()) as AboutContent;
  } catch {
    return NextResponse.json({ error: "Invalid about payload." }, { status: 400 });
  }
  try {
    return NextResponse.json(await saveAbout(body));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
