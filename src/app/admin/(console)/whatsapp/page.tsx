"use client";

import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, TextArea, TextInput, Toggle } from "@/admin/ui/fields";
import type { WhatsAppButtonConfig } from "@/lib/whatsapp";

type Payload = { config: WhatsAppButtonConfig };

export default function AdminWhatsAppPage() {
  const { data, error, loading, reload, setData } = useAdminQuery<Payload>("/api/admin/whatsapp");
  const [draft, setDraft] = useState<WhatsAppButtonConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const form = draft ?? data?.config;

  if (loading && !form) return <LoadingState label="Loading WhatsApp settings…" />;
  if ((error || !form) && !draft) {
    return <ErrorState message={error || "Could not load WhatsApp settings."} onRetry={() => reload()} />;
  }
  if (!form) return <LoadingState label="Loading WhatsApp settings…" />;

  function patch(partial: Partial<WhatsAppButtonConfig>) {
    setDraft((current) => ({ ...(current ?? data!.config), ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setMessage("");
    try {
      const result = await adminJson<Payload & { message?: string }>("/api/admin/whatsapp", {
        method: "PUT",
        body: JSON.stringify({ config: form }),
      });
      setDraft(result.config);
      setData(result);
      setMessage(result.message || "WhatsApp button saved.");
    } catch (err) {
      setSaveError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="WhatsApp"
        description="Floating contact button on the public site. Use the full number with country code, no + or spaces."
      />
      <form onSubmit={onSubmit} className="grid max-w-xl gap-4 rounded-xl border border-white/8 bg-elevated p-5">
        <Toggle
          checked={form.enabled}
          onChange={(enabled) => patch({ enabled })}
          label={form.enabled ? "Button is visible" : "Button is hidden"}
        />
        <Field label="WhatsApp number" hint="Example: 947XXXXXXXX">
          <TextInput
            value={form.phone}
            inputMode="numeric"
            autoComplete="tel"
            placeholder="947XXXXXXXX"
            onChange={(event) => patch({ phone: event.target.value })}
          />
        </Field>
        <Field label="Default message">
          <TextArea value={form.message} onChange={(event) => patch({ message: event.target.value })} />
        </Field>
        <Field label="Tooltip">
          <TextInput value={form.tooltip} onChange={(event) => patch({ tooltip: event.target.value })} />
        </Field>
        {saveError ? <p className="text-sm text-red-300">{saveError}</p> : null}
        {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save WhatsApp"}
        </AdminButton>
      </form>
    </div>
  );
}
