import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getSocial, saveSocial } from "@/server/cms/repo";
import type { SocialLinks } from "@/types/cms";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json(await getSocial());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: SocialLinks;
  try {
    body = (await request.json()) as SocialLinks;
  } catch {
    return NextResponse.json({ error: "Invalid social payload." }, { status: 400 });
  }
  try {
    return NextResponse.json(await saveSocial(body));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
