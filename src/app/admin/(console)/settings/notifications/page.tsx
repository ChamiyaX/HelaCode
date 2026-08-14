"use client";

import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Toggle } from "@/admin/ui/fields";

type TelegramStatus = {
  enabled: boolean;
  configured: boolean;
  connected: boolean;
  botUsername: string | null;
  chatIdMasked: string;
  chatCount: number;
  lastNotificationAt: string | null;
};

type Payload = { telegram: TelegramStatus; message?: string };

function formatStamp(value: string | null) {
  if (!value) return "None yet";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "None yet";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export default function AdminTelegramNotificationsPage() {
  const { data, error, loading, reload, setData } = useAdminQuery<Payload>("/api/admin/telegram");
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const telegram = data?.telegram;

  if (loading && !telegram) return <LoadingState label="Loading Telegram settings…" />;
  if (error || !telegram) {
    return <ErrorState message={error || "Could not load Telegram settings."} onRetry={() => reload()} />;
  }

  async function saveEnabled(enabled: boolean) {
    setSaving(true);
    setSaveError("");
    setMessage("");
    try {
      const result = await adminJson<Payload>("/api/admin/telegram", {
        method: "PUT",
        body: JSON.stringify({ enabled }),
      });
      setData(result);
      setMessage(result.message || "Telegram settings saved.");
    } catch (err) {
      setSaveError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function sendTest() {
    setTesting(true);
    setSaveError("");
    setMessage("");
    try {
      const result = await adminJson<Payload>("/api/admin/telegram", { method: "POST" });
      setData(result);
      setMessage(result.message || "Test notification sent.");
    } catch (err) {
      setSaveError(err instanceof AdminApiError || err instanceof Error ? err.message : "Test failed");
    } finally {
      setTesting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        description="Instant Telegram alerts for new website enquiries. Admin Panel enquiries stay the source of truth."
      />

      <div className="grid max-w-xl gap-4">
        <section className="rounded-xl border border-white/8 bg-elevated p-5">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-gold">Telegram</p>

          {!telegram.configured ? (
            <div className="mt-4 space-y-3 text-sm">
              <p className="text-white/70">
                <span className="mr-2 inline-block size-2 rounded-full bg-white/25" />
                Not Configured
              </p>
              <p className="text-white/45">
                Add <span className="text-white/70">TELEGRAM_BOT_TOKEN</span> and{" "}
                <span className="text-white/70">TELEGRAM_ADMIN_CHAT_ID</span> to the server environment, then
                reload this page.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4">
              <Toggle
                checked={telegram.enabled}
                onChange={(enabled) => {
                  void saveEnabled(enabled);
                }}
                label={telegram.enabled ? "Telegram Notifications · Enabled" : "Telegram Notifications · Off"}
              />
              <p className="text-sm text-white/60">
                Bot status:{" "}
                <span className={telegram.connected ? "text-emerald-300" : "text-amber-200"}>
                  {telegram.connected
                    ? `✓ Connected${telegram.botUsername ? ` · ${telegram.botUsername}` : ""}`
                    : "Could not reach Telegram"}
                </span>
              </p>
              <p className="text-sm text-white/60">
                Admin Chat ID: <span className="font-mono text-white/80">{telegram.chatIdMasked}</span>
              </p>
              <p className="text-sm text-white/60">
                Last notification: <span className="text-white/80">{formatStamp(telegram.lastNotificationAt)}</span>
              </p>
              <div>
                <AdminButton type="button" onClick={() => void sendTest()} disabled={testing || saving || !telegram.enabled}>
                  {testing ? "Sending…" : "Send Test Notification"}
                </AdminButton>
              </div>
            </div>
          )}

          {saveError ? <p className="mt-4 text-sm text-red-300">{saveError}</p> : null}
          {message ? <p className="mt-4 text-sm text-emerald-300">{message}</p> : null}
        </section>

        <section className="rounded-xl border border-white/8 bg-elevated p-5 text-sm text-white/55">
          <p className="font-medium text-white/80">How to connect Telegram</p>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>Open Telegram.</li>
            <li>Create a bot with BotFather and copy the Bot Token.</li>
            <li>Add the bot to your Telegram account or admin group.</li>
            <li>
              Set <span className="text-white/75">TELEGRAM_BOT_TOKEN</span> and{" "}
              <span className="text-white/75">TELEGRAM_ADMIN_CHAT_ID</span> in the server environment. Use a comma
              to add more chat IDs later.
            </li>
            <li>Reload this page, turn notifications on, and send a test.</li>
          </ol>
          <p className="mt-4 text-[12px] text-white/35">
            The bot token stays on the server. It is never stored in the database or shown in this panel.
          </p>
        </section>
      </div>
    </div>
  );
}
