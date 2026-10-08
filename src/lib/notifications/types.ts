/** Stable notification event kinds (used by UI filters and future channel adapters). */
export const notificationKinds = [
  "project.submitted",
  "enquiry.new",
  "quotation.created",
  "quotation.sent",
  "quotation.accepted",
  "quotation.change_requested",
  "payment.recorded",
  "message.new",
  "project.status_changed",
  "file.uploaded",
  "client.action_required",
  "general",
] as const;

export type NotificationKind = (typeof notificationKinds)[number];

export type NotificationAudience = "admin" | "client";

/** Delivery channels — in_app is always used; others plug in later. */
export const notificationChannels = ["in_app", "email", "whatsapp", "telegram"] as const;
export type NotificationChannel = (typeof notificationChannels)[number];

export type ChannelDeliveryStatus = "pending" | "delivered" | "skipped" | "failed";

export type ChannelState = Partial<Record<NotificationChannel, ChannelDeliveryStatus>>;

export type NotificationRecord = {
  id: string;
  audience: NotificationAudience;
  kind: NotificationKind | string;
  projectId: string | null;
  clientId: string | null;
  title: string;
  body: string;
  href: string;
  meta: Record<string, unknown>;
  channelState: ChannelState;
  readAt: string | null;
  createdAt: string;
  projectReference?: string;
  projectName?: string;
};

export type NotifyTarget = {
  audience: NotificationAudience;
  projectId?: string | null;
  clientId?: string | null;
  href?: string;
};

export type NotifyInput = {
  kind: NotificationKind;
  title: string;
  body?: string;
  targets: NotifyTarget[];
  meta?: Record<string, unknown>;
  /** Channels to attempt beyond in_app. Defaults to in_app only until adapters are enabled. */
  channels?: NotificationChannel[];
};

export type OutboundNotification = {
  id: string;
  kind: NotificationKind;
  audience: NotificationAudience;
  title: string;
  body: string;
  href: string;
  projectId: string | null;
  clientId: string | null;
  meta: Record<string, unknown>;
};

export const notificationKindLabels: Record<NotificationKind, string> = {
  "project.submitted": "New project",
  "enquiry.new": "New enquiry",
  "quotation.created": "Quotation created",
  "quotation.sent": "Quotation sent",
  "quotation.accepted": "Quotation accepted",
  "quotation.change_requested": "Change requested",
  "payment.recorded": "Payment recorded",
  "message.new": "New message",
  "project.status_changed": "Status changed",
  "file.uploaded": "File uploaded",
  "client.action_required": "Action required",
  general: "Update",
};
