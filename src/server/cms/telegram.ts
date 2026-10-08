import { createServiceClient } from "@/lib/supabase/service";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isServiceRoleConfigured, isSupabaseConfigured } from "@/lib/supabase/env";
import {
  defaultTelegramSettings,
  getTelegramAdminChatIds,
  getTelegramBotIdentity,
  isTelegramConfigured,
  maskChatId,
  normalizeTelegramSettings,
  sendEnquiryTelegram,
  sendProjectBriefTelegram,
  sendTelegramTestMessage,
  type TelegramProjectBriefNotice,
  type TelegramChannelSettings,
  type TelegramEnquiryNotice,
  type TelegramPublicStatus,
} from "@/lib/telegram";

const TG_STORE_KEY = "tg_notify";

function missingSchema(error: { message?: string; code?: string } | null) {
  if (!error) return false;
  const message = error.message ?? "";
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    error.code === "42703" ||
    /does not exist|schema cache|could not find/i.test(message)
  );
}

async function readStoredSettings(client: Awaited<ReturnType<typeof createSupabaseServerClient>>) {
  const { data: settings } = await client.from("site_settings").select("telegram_notifications").limit(1).maybeSingle();
  const fromSettings = (settings as { telegram_notifications?: unknown } | null)?.telegram_notifications;

  const { data: row } = await client.from("social_links").select("url").eq("platform", TG_STORE_KEY).maybeSingle();
  let fromLink: unknown = null;
  if (row?.url) {
    try {
      fromLink = JSON.parse(row.url);
    } catch {
      fromLink = null;
    }
  }

  const stored =
    fromSettings && typeof fromSettings === "object" && Object.keys(fromSettings as object).length > 0
      ? fromSettings
      : fromLink;
  return stored ? normalizeTelegramSettings(stored) : defaultTelegramSettings();
}

async function writeStoredSettings(settings: TelegramChannelSettings) {
  const client = isServiceRoleConfigured() ? createServiceClient() : await createSupabaseServerClient();
  const payload = { enabled: settings.enabled, last_sent_at: settings.lastSentAt };

  const { data: existing } = await client.from("site_settings").select("id").limit(1).maybeSingle();
  if (existing?.id) {
    const { error } = await client
      .from("site_settings")
      .update({ telegram_notifications: payload })
      .eq("id", existing.id);
    if (error && !missingSchema(error)) throw new Error(error.message);
  }

  const { error: linkError } = await client.from("social_links").upsert(
    {
      platform: TG_STORE_KEY,
      url: JSON.stringify(payload),
      sort_order: 91,
    },
    { onConflict: "platform" },
  );
  if (linkError && !missingSchema(linkError)) throw new Error(linkError.message);
}

export async function getTelegramChannelSettings(): Promise<TelegramChannelSettings> {
  const client = isSupabaseConfigured()
    ? isServiceRoleConfigured()
      ? createServiceClient()
      : await createSupabaseServerClient()
    : null;
  if (!client) return defaultTelegramSettings();
  try {
    return await readStoredSettings(client);
  } catch {
    return defaultTelegramSettings();
  }
}

export async function saveTelegramEnabled(enabled: boolean) {
  const current = await getTelegramChannelSettings();
  const next = { ...current, enabled };
  await writeStoredSettings(next);
  return next;
}

async function recordTelegramSuccess(enquiryId?: string) {
  const current = await getTelegramChannelSettings();
  await writeStoredSettings({ ...current, lastSentAt: new Date().toISOString() });

  if (!enquiryId || !isServiceRoleConfigured()) return;
  const supabase = createServiceClient();
  const { error } = await supabase
    .from("enquiries")
    .update({
      telegram_notification_sent: true,
      telegram_notification_sent_at: new Date().toISOString(),
    })
    .eq("id", enquiryId);
  if (error && !missingSchema(error)) {
    console.error("[telegram]", {
      at: new Date().toISOString(),
      enquiryId,
      type: "mark_sent_failed",
      message: error.message,
    });
  }
}

async function alreadySent(enquiryId: string) {
  if (!isServiceRoleConfigured()) return false;
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("enquiries")
    .select("telegram_notification_sent")
    .eq("id", enquiryId)
    .maybeSingle();
  if (error && missingSchema(error)) return false;
  if (error) return false;
  return Boolean((data as { telegram_notification_sent?: boolean } | null)?.telegram_notification_sent);
}

export async function notifyProjectBriefTelegram(notice: TelegramProjectBriefNotice) {
  try {
    const settings = await getTelegramChannelSettings();
    if (!settings.enabled) {
      console.warn("[telegram] Skipping project brief — notifications are turned off.");
      return;
    }
    if (!isTelegramConfigured()) {
      console.warn("[telegram] Skipping project brief — bot token or admin chat id is missing.");
      return;
    }
    const delivered = await sendProjectBriefTelegram(notice);
    if (delivered) await recordTelegramSuccess();
    else console.error("[telegram] Project brief was not delivered.", { reference: notice.reference });
  } catch (error) {
    console.error("[telegram]", {
      at: new Date().toISOString(),
      reference: notice.reference,
      type: "project_brief_failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function notifyEnquiryTelegram(enquiry: TelegramEnquiryNotice) {
  try {
    const settings = await getTelegramChannelSettings();
    if (!settings.enabled) return;
    if (!isTelegramConfigured()) return;
    if (await alreadySent(enquiry.id)) return;

    const delivered = await sendEnquiryTelegram(enquiry);
    if (delivered) await recordTelegramSuccess(enquiry.id);
  } catch (error) {
    console.error("[telegram]", {
      at: new Date().toISOString(),
      enquiryId: enquiry.id,
      type: "notify_failed",
      message: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function getTelegramAdminStatus(): Promise<TelegramPublicStatus> {
  const settings = await getTelegramChannelSettings();
  const chatIds = getTelegramAdminChatIds();
  const configured = isTelegramConfigured();
  const identity = configured ? await getTelegramBotIdentity() : { connected: false, username: null };

  return {
    enabled: settings.enabled,
    configured,
    connected: identity.connected,
    botUsername: identity.username,
    chatIdMasked: chatIds.length ? chatIds.map(maskChatId).join(", ") : "Not set",
    chatCount: chatIds.length,
    lastNotificationAt: settings.lastSentAt,
  };
}

export async function sendAdminTelegramTest() {
  const settings = await getTelegramChannelSettings();
  if (!settings.enabled) {
    return { ok: false as const, error: "Telegram notifications are turned off." };
  }
  const result = await sendTelegramTestMessage();
  if (result.ok) await recordTelegramSuccess();
  return result;
}
