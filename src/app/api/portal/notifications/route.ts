import { NextResponse } from "next/server";
import { logAndPublicError } from "@/lib/security/public-error";
import { isPortalAuthContext, requirePortalApiAuth } from "@/server/portal/auth";
import {
  countPortalUnread,
  listPortalNotifications,
  markAllPortalNotificationsRead,
  markPortalNotificationRead,
} from "@/server/notifications/store";

export async function GET(request: Request) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("count") === "1") {
      return NextResponse.json({ unread: await countPortalUnread(auth.session.projectId) });
    }
    const [notifications, unread] = await Promise.all([
      listPortalNotifications(auth.session.projectId, 60),
      countPortalUnread(auth.session.projectId),
    ]);
    return NextResponse.json({ notifications, unread });
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-notifications", error, "Could not load notifications.") },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await requirePortalApiAuth();
  if (!isPortalAuthContext(auth)) return auth;
  try {
    const body = (await request.json()) as { id?: string; all?: boolean };
    if (body.all) {
      const updated = await markAllPortalNotificationsRead(auth.session.projectId);
      return NextResponse.json({ ok: true, updated, unread: 0 });
    }
    if (!body.id) {
      return NextResponse.json({ error: "Notification id is required." }, { status: 400 });
    }
    await markPortalNotificationRead(auth.session.projectId, body.id);
    return NextResponse.json({
      ok: true,
      unread: await countPortalUnread(auth.session.projectId),
    });
  } catch (error) {
    return NextResponse.json(
      { error: logAndPublicError("portal-notifications-patch", error, "Could not update notification.") },
      { status: 500 },
    );
  }
}
