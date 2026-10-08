"use client";

import { NotificationCenter } from "@/components/notifications/NotificationCenter";

export default function AdminNotificationsPage() {
  return <NotificationCenter apiPath="/api/admin/notifications" variant="admin" />;
}
