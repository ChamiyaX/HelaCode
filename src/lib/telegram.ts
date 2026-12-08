export type TelegramEnquiryNotice = {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  message: string;
  createdAt?: string;
};

export type TelegramChannelSettings = {
  enabled: boolean;
  lastSentAt: string | null;
};

export type TelegramPublicStatus = {
  enabled: boolean;
  configured: boolean;
  connected: boolean;
  botUsername: string | null;
  chatIdMasked: string;
  chatCount: number;
  lastNotificationAt: string | null;
};

const TELEGRAM_API = "https://api.telegram.org";
const MAX_FIELD = 500;
const MAX_MESSAGE = 900;
const sentEnquiryIds = new Set<string>();

export function getTelegramBotToken() {
  return (process.env.TELEGRAM_BOT_TOKEN ?? "").trim();
}

export function getTelegramAdminChatIds(): string[] {
  const raw = (process.env.TELEGRAM_ADMIN_CHAT_ID ?? "").trim();
  if (!raw) return [];
  return [...new Set(raw.split(/[\s,;]+/).map((id) => id.trim()).filter(Boolean))];
}

export function isTelegramConfigured() {
  return Boolean(getTelegramBotToken() && getTelegramAdminChatIds().length);
}

export function maskChatId(id: string) {
  if (id.length <= 4) return "••••";
  return `${"•".repeat(Math.min(12, id.length - 4))}${id.slice(-4)}`;
}

export function escapeTelegramHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function sanitizeTelegramField(value: string, max = MAX_FIELD) {
  const compact = value.replace(/\s+/g, " ").trim().slice(0, max);
  const withoutCommands = compact.replace(/(^|\s)\//g, "$1");
  const withoutSchemes = withoutCommands.replace(/https?:\/\//gi, "").replace(/t\.me\//gi, "");
  return escapeTelegramHtml(withoutSchemes || "—");
}

export function defaultTelegramSettings(): TelegramChannelSettings {
  return { enabled: true, lastSentAt: null };
}

export function normalizeTelegramSettings(input: unknown): TelegramChannelSettings {
  const row = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const last =
    typeof row.lastSentAt === "string"
      ? row.lastSentAt
      : typeof row.last_sent_at === "string"
        ? row.last_sent_at
        : null;
  return {
    enabled: row.enabled !== false && row.enabled !== "false",
    lastSentAt: last,
  };
}

function formatEnquiryTime(iso?: string) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString();
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatEnquiryTelegramHtml(enquiry: TelegramEnquiryNotice) {
  const service = sanitizeTelegramField(enquiry.service);
  const body = sanitizeTelegramField(enquiry.message, MAX_MESSAGE);
  return [
    "<b>🔔 NEW HELACODE ENQUIRY</b>",
    "",
    "👤 <b>Name</b>",
    sanitizeTelegramField(enquiry.name),
    "",
    "📧 <b>Email</b>",
    sanitizeTelegramField(enquiry.email),
    "",
    "📱 <b>Phone</b>",
    sanitizeTelegramField(enquiry.phone || "—"),
    "",
    "📌 <b>Service</b>",
    service,
    "",
    "💬 <b>Message</b>",
    body,
    "",
    "🕐 <b>Time</b>",
    escapeTelegramHtml(formatEnquiryTime(enquiry.createdAt)),
    "",
    "━━━━━━━━━━━━━━━━━━",
    "",
    "🌐 HelaCode",
  ].join("\n");
}

export function formatTelegramTestHtml() {
  return [
    "<b>🟢 HELACODE TELEGRAM TEST</b>",
    "",
    "Telegram notifications are working correctly.",
    "",
    "Test notification sent from HelaCode Admin Panel.",
  ].join("\n");
}

function logTelegramError(details: {
  enquiryId?: string;
  status?: number;
  type: string;
  message?: string;
}) {
  console.error("[telegram]", {
    at: new Date().toISOString(),
    enquiryId: details.enquiryId ?? null,
    type: details.type,
    status: details.status ?? null,
    message: details.message ?? null,
  });
}

type TelegramApiResult = { ok: boolean; description?: string; result?: { username?: string } };

async function telegramMethod(method: string, body: Record<string, unknown>): Promise<TelegramApiResult> {
  const token = getTelegramBotToken();
  if (!token) {
    return { ok: false, description: "Bot token is not configured." };
  }

  const response = await fetch(`${TELEGRAM_API}/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });

  const payload = (await response.json().catch(() => ({}))) as TelegramApiResult & { description?: string };
  if (!response.ok || payload.ok === false) {
    return {
      ok: false,
      description: payload.description || `Telegram HTTP ${response.status}`,
    };
  }
  return payload;
}

export async function getTelegramBotIdentity() {
  if (!getTelegramBotToken()) return { connected: false, username: null as string | null };
  try {
    const result = await telegramMethod("getMe", {});
    if (!result.ok) return { connected: false, username: null as string | null };
    const username = result.result?.username ? `@${result.result.username}` : null;
    return { connected: true, username };
  } catch {
    return { connected: false, username: null as string | null };
  }
}

function enquiryAdminUrl(enquiryId: string) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "").trim().replace(/\/+$/, "");
  if (!base.startsWith("https://")) return null;
  return `${base}/admin/enquiries/${enquiryId}`;
}

async function sendHtmlToAdmins(html: string, enquiryId?: string) {
  const chatIds = getTelegramAdminChatIds();
  if (!chatIds.length) {
    logTelegramError({ enquiryId, type: "not_configured", message: "Admin chat ID missing." });
    return false;
  }

  const replyMarkup =
    enquiryId && enquiryAdminUrl(enquiryId)
      ? {
          inline_keyboard: [[{ text: "View Enquiry", url: enquiryAdminUrl(enquiryId) }]],
        }
      : undefined;

  let delivered = 0;
  for (const chatId of chatIds) {
    try {
      const result = await telegramMethod("sendMessage", {
        chat_id: chatId,
        text: html,
        parse_mode: "HTML",
        disable_web_page_preview: true,
        ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
      });
      if (result.ok) {
        delivered += 1;
      } else {
        logTelegramError({
          enquiryId,
          type: "send_failed",
          message: result.description,
        });
      }
    } catch (error) {
      logTelegramError({
        enquiryId,
        type: "network_error",
        message: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  return delivered > 0;
}

export async function sendTelegramTestMessage() {
  if (!isTelegramConfigured()) {
    return { ok: false as const, error: "Telegram is not configured. Add TELEGRAM_BOT_TOKEN and TELEGRAM_ADMIN_CHAT_ID." };
  }
  const ok = await sendHtmlToAdmins(formatTelegramTestHtml());
  return ok
    ? { ok: true as const }
    : { ok: false as const, error: "Telegram did not accept the test message." };
}

export type TelegramProjectBriefNotice = {
  reference: string;
  name: string;
  email: string;
  phone: string;
  projectName: string;
  projectType: string;
  estimate: string;
  emailStatus?: string;
};

export function formatProjectBriefTelegramHtml(notice: TelegramProjectBriefNotice) {
  return [
    "<b>🎉 NEW PROJECT BRIEF</b>",
    "",
    "📁 <b>Reference</b>",
    `<code>${sanitizeTelegramField(notice.reference)}</code>`,
    "",
    "👤 <b>Name</b>",
    sanitizeTelegramField(notice.name),
    "",
    "📧 <b>Email</b>",
    sanitizeTelegramField(notice.email),
    "",
    "📱 <b>Phone</b>",
    sanitizeTelegramField(notice.phone || "—"),
    "",
    "📌 <b>Project</b>",
    sanitizeTelegramField(notice.projectName),
    "",
    "🧩 <b>Type</b>",
    sanitizeTelegramField(notice.projectType || "—"),
    "",
    "💰 <b>Estimate</b>",
    sanitizeTelegramField(notice.estimate || "—"),
    "",
    "✉️ <b>Email</b>",
    sanitizeTelegramField(notice.emailStatus || "—"),
    "",
    "🕐 <b>Time</b>",
    escapeTelegramHtml(formatEnquiryTime()),
    "",
    "━━━━━━━━━━━━━━━━━━",
    "",
    "🌐 HelaCode",
  ].join("\n");
}

export async function sendProjectBriefTelegram(notice: TelegramProjectBriefNotice) {
  return sendHtmlToAdmins(formatProjectBriefTelegramHtml(notice));
}

export async function sendEnquiryTelegram(enquiry: TelegramEnquiryNotice) {
  if (!enquiry.id || sentEnquiryIds.has(enquiry.id)) return false;
  sentEnquiryIds.add(enquiry.id);
  if (sentEnquiryIds.size > 500) {
    const first = sentEnquiryIds.values().next().value;
    if (first) sentEnquiryIds.delete(first);
  }

  const html = formatEnquiryTelegramHtml(enquiry);
  return sendHtmlToAdmins(html, enquiry.id);
}

export type TelegramAdminSecurityNotice = {
  event: "signed_in" | "locked_out";
  email: string;
  ip: string;
  userAgent: string;
  twoFactor?: boolean;
};

/** Security alerts always go out when Telegram is configured, even if enquiry alerts are switched off. */
export async function sendAdminSecurityTelegram(notice: TelegramAdminSecurityNotice) {
  if (!isTelegramConfigured()) return false;
  const title =
    notice.event === "signed_in"
      ? "🔐 <b>Admin sign-in</b>"
      : "🚨 <b>Admin sign-in blocked</b> (too many failed attempts)";
  const lines = [
    title,
    "",
    `<b>Account:</b> ${sanitizeTelegramField(notice.email || "unknown", 120)}`,
    `<b>IP:</b> ${sanitizeTelegramField(notice.ip || "unknown", 64)}`,
    `<b>Device:</b> ${sanitizeTelegramField(notice.userAgent || "unknown", 160)}`,
  ];
  if (notice.event === "signed_in") {
    lines.push(`<b>Two-factor:</b> ${notice.twoFactor ? "yes" : "not enabled"}`);
  }
  lines.push(`<b>Time:</b> ${new Date().toISOString().replace("T", " ").slice(0, 19)} UTC`);
  lines.push("", "Not you? Change the admin password and rotate ADMIN_ENTRY_KEY.");
  return sendHtmlToAdmins(lines.join("\n"));
}
