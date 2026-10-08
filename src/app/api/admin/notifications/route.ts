import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/cms/auth";
import {
  countAdminUnread,
  listAdminNotifications,
  markAllAdminNotificationsRead,
  markAdminNotificationRead,
} from "@/server/notifications/store";

export async function GET(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("count") === "1") {
      return NextResponse.json({ unread: await countAdminUnread() });
    }
    const [notifications, unread] = await Promise.all([
      listAdminNotifications(60),
      countAdminUnread(),
    ]);
    return NextResponse.json({ notifications, unread });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not load notifications." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const gate = await requireAdmin();
  if (!gate.ok) return gate.response;
  try {
    const body = (await request.json()) as { id?: string; all?: boolean };
    if (body.all) {
      const updated = await markAllAdminNotificationsRead();
      return NextResponse.json({ ok: true, updated, unread: 0 });
    }
    if (!body.id) {
      return NextResponse.json({ error: "Notification id is required." }, { status: 400 });
    }
    await markAdminNotificationRead(body.id);
    return NextResponse.json({ ok: true, unread: await countAdminUnread() });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not update notification." },
      { status: 500 },
    );
  }
}
