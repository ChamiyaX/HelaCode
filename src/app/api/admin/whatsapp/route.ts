import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { getWhatsAppButton, saveWhatsAppButton } from "@/server/cms/repo";
import type { WhatsAppButtonConfig } from "@/lib/whatsapp";

export async function GET() {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    return NextResponse.json({ config: await getWhatsAppButton() });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  let body: { config?: WhatsAppButtonConfig };
  try {
    body = (await request.json()) as { config?: WhatsAppButtonConfig };
  } catch {
    return NextResponse.json({ error: "Invalid WhatsApp payload." }, { status: 400 });
  }
  try {
    const config = await saveWhatsAppButton(body.config);
    return NextResponse.json({ config, message: "WhatsApp button saved." });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
