import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import {
  getAdminConversation,
  markAdminMessagesRead,
  sendAdminMessage,
} from "@/server/messages/store";

type Ctx = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { projectId } = await ctx.params;
  try {
    await markAdminMessagesRead(projectId);
    const conversation = await getAdminConversation(projectId);
    if (!conversation) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    return NextResponse.json(conversation);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}

export async function POST(request: Request, ctx: Ctx) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  const { projectId } = await ctx.params;
  try {
    const form = await request.formData();
    const body = String(form.get("body") ?? "");
    const fileValue = form.get("file");
    const file = fileValue instanceof File && fileValue.size > 0 ? fileValue : null;
    const created = await sendAdminMessage({
      projectId,
      body,
      senderName: gate.session.email?.split("@")[0] || "HelaCode",
      file,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 400 });
  }
}
