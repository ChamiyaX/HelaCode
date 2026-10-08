import type { OutboundNotification } from "@/lib/notifications/types";
import { registerNotificationChannel } from "@/lib/notifications/channels";
import {
  getTelegramBotToken,
  getTelegramAdminChatIds,
  isTelegramConfigured,
  escapeTelegramHtml,
} from "@/lib/telegram";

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

function formatNotificationHtml(notification: OutboundNotification): string {
  const emoji = getEmoji(notification.kind);
  const title = escapeTelegramHtml(notification.title);
  const body = notification.body ? escapeTelegramHtml(notification.body) : "";
  
  const lines: string[] = [`<b>${emoji} ${title}</b>`];
  
  if (body) {
    lines.push(body);
  }
  
  if (notification.meta?.reference) {
    lines.push("");
    lines.push(`📁 <code>${escapeTelegramHtml(String(notification.meta.reference))}</code>`);
  }
  
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://helacode.lk";
  if (notification.href && notification.href.startsWith("/")) {
    lines.push(`🔗 <a href="${siteUrl}${notification.href}">View in Admin</a>`);
  }
  
  return lines.join("\n");
}

async function sendHtmlToAdmins(html: string): Promise<boolean> {
  const token = getTelegramBotToken();
  const chatIds = getTelegramAdminChatIds();
  
  if (!token || !chatIds.length) return false;
  
  let success = false;
  for (const chatId of chatIds) {
    try {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: html,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
      });
      if (response.ok) {
        success = true;
      } else {
        const detail = await response.text().catch(() => "");
        console.error("[telegram-notifications]", response.status, detail.slice(0, 300));
      }
    } catch (error) {
      console.error("[telegram-notifications]", error instanceof Error ? error.message : error);
    }
  }
  return success;
}

export async function sendTelegramNotification(notification: OutboundNotification): Promise<void> {
  if (!isTelegramConfigured()) return;
  
  const html = formatNotificationHtml(notification);
  await sendHtmlToAdmins(html);
}

registerNotificationChannel({
  channel: "telegram",
  enabled: () => isTelegramConfigured(),
  send: async (notification) => {
    if (notification.audience !== "admin") return;
    await sendTelegramNotification(notification);
  },
});
