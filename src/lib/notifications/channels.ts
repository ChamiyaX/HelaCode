import type { NotificationChannel, OutboundNotification } from "@/lib/notifications/types";

/**
 * Pluggable delivery adapter. Register email / WhatsApp / Telegram later
 * without changing emit() call sites.
 */
export type NotificationChannelAdapter = {
  channel: NotificationChannel;
  /** When false, emit marks the channel as skipped. */
  enabled: () => boolean | Promise<boolean>;
  send: (notification: OutboundNotification) => Promise<void>;
};

const adapters = new Map<NotificationChannel, NotificationChannelAdapter>();

export function registerNotificationChannel(adapter: NotificationChannelAdapter) {
  adapters.set(adapter.channel, adapter);
}

export function getNotificationChannel(channel: NotificationChannel) {
  return adapters.get(channel);
}

export function listNotificationChannels() {
  return [...adapters.values()];
}

/** Built-in: persistence is handled by emit(); this adapter is a no-op success marker. */
registerNotificationChannel({
  channel: "in_app",
  enabled: () => true,
  send: async () => undefined,
});

/**
 * Stubs for future integrations — intentionally skipped until configured.
 * Replace `enabled` / `send` (or re-register) when wiring providers.
 */
registerNotificationChannel({
  channel: "email",
  enabled: () => false,
  send: async () => {
    throw new Error("Email channel is not configured.");
  },
});

registerNotificationChannel({
  channel: "whatsapp",
  enabled: () => false,
  send: async () => {
    throw new Error("WhatsApp channel is not configured.");
  },
});

registerNotificationChannel({
  channel: "telegram",
  enabled: () => false,
  send: async () => {
    throw new Error("Telegram channel adapter is not configured for project events.");
  },
});
