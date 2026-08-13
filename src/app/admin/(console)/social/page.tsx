"use client";

import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, TextInput } from "@/admin/ui/fields";
import type { SocialLinks } from "@/types/cms";

const fields: { key: keyof SocialLinks; label: string; placeholder: string }[] = [
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/…" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/…" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/…" },
  { key: "github", label: "GitHub", placeholder: "https://github.com/…" },
  { key: "whatsapp", label: "WhatsApp", placeholder: "https://wa.me/… or phone number" },
];

export default function AdminSocialPage() {
  const { data, error, loading, reload } = useAdminQuery<SocialLinks>("/api/admin/social");
  const [draft, setDraft] = useState<SocialLinks | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const form = draft ?? data;

  if (loading || !form) {
    if (error) return <ErrorState message={error} onRetry={() => reload()} />;
    return <LoadingState label="Loading social links…" />;
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setMessage("");
    try {
      await adminJson("/api/admin/social", { method: "PUT", body: JSON.stringify(form) });
      setMessage("Social links saved.");
    } catch (err) {
      setSaveError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Social links" description="Public profile URLs used on contact and about." />
      <form onSubmit={onSubmit} className="grid max-w-xl gap-4 rounded-xl border border-white/8 bg-elevated p-5">
        {fields.map((field) => (
          <Field key={field.key} label={field.label}>
            <TextInput
              value={form[field.key]}
              placeholder={field.placeholder}
              onChange={(e) => setDraft({ ...form, [field.key]: e.target.value })}
            />
          </Field>
        ))}
        {saveError ? <p className="text-sm text-red-300">{saveError}</p> : null}
        {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save links"}
        </AdminButton>
      </form>
    </div>
  );
}
