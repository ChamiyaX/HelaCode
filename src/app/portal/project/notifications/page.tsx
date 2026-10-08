"use client";

import { NotificationCenter } from "@/components/notifications/NotificationCenter";

export default function PortalNotificationsPage() {
  return <NotificationCenter apiPath="/api/portal/notifications" variant="portal" />;
}
