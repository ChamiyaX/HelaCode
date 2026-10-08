import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import { adminUnreadMessageCount, listAdminConversations } from "@/server/messages/store";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const url = new URL(request.url);
    if (url.searchParams.get("unreadCount") === "1") {
      return NextResponse.json({ count: await adminUnreadMessageCount() });
    }
    return NextResponse.json(await listAdminConversations());
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Failed." }, { status: 500 });
  }
}
