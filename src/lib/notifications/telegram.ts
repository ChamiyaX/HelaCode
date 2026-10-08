import type { OutboundNotification } from "@/lib/notifications/types";
import { registerNotificationChannel } from "@/lib/notifications/channels";

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN ?? "";
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID ?? "";

export function isTelegramConfigured() {
  return Boolean(TELEGRAM_BOT_TOKEN.trim() && TELEGRAM_CHAT_ID.trim());
}

function escapeMarkdown(text: string): string {
  return text.replace(/[_*[\]()~`>#+\-=|{}.!\\]/g, "\\$&");
}

function formatNotification(notification: OutboundNotification): string {
  const emoji = getEmoji(notification.kind);
  const title = escapeMarkdown(notification.title);
  const body = notification.body ? escapeMarkdown(notification.body) : "";
  
  let message = `${emoji} *${title}*`;
  
  if (body) {
    message += `\n${body}`;
  }
  
  if (notification.projectId && notification.meta?.reference) {
    message += `\n\n📁 Project: \`${escapeMarkdown(String(notification.meta.reference))}\``;
  }
  
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://helacode.lk";
  if (notification.href && notification.href.startsWith("/")) {
    message += `\n🔗 [View in Admin](${siteUrl}${notification.href})`;
  }
  
  return message;
}

function getEmoji(kind: string): string {
  switch (kind) {
    case "project.submitted":
      return "🎉";
    case "enquiry.new":
      return "📩";
    case "quotation.created":
      return "📝";
    case "quotation.sent":
      return "📤";
    case "quotation.accepted":
      return "✅";
    case "quotation.change_requested":
      return "🔄";
    case "payment.recorded":
      return "💰";
    case "message.new":
      return "💬";
    case "project.status_changed":
      return "📊";
    case "file.uploaded":
      return "📎";
    default:
      return "🔔";
  }
}

async function sendTelegramMessage(text: string): Promise<void> {
  const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
  
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: TELEGRAM_CHAT_ID,
      text,
      parse_mode: "MarkdownV2",
      disable_web_page_preview: true,
    }),
  });
  
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    console.error("[telegram] Send failed:", error);
    throw new Error("Failed to send Telegram notification");
  }
}

export async function sendTelegramNotification(notification: OutboundNotification): Promise<void> {
  if (!isTelegramConfigured()) {
    return;
  }
  
  const message = formatNotification(notification);
  await sendTelegramMessage(message);
}

registerNotificationChannel({
  channel: "telegram",
  enabled: () => isTelegramConfigured(),
  send: async (notification) => {
    if (notification.audience !== "admin") {
      return;
    }
    await sendTelegramNotification(notification);
  },
});
