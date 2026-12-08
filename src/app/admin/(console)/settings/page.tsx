"use client";

import Link from "next/link";
import { useState } from "react";
import { adminWebsiteLinks } from "@/admin/config";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, TextInput } from "@/admin/ui/fields";
import { SecurityPanel } from "@/admin/ui/SecurityPanel";
import type { CmsSettings } from "@/types/cms";

type SettingsPayload = {
  settings: CmsSettings;
  auth: { configured: boolean; sessionEmail: string; serviceRole?: boolean };
  note: string;
};

export default function AdminSettingsPage() {
  const { data, error, loading, reload } = useAdminQuery<SettingsPayload>("/api/admin/settings");
  const [emailDraft, setEmailDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const email = emailDraft ?? data?.settings.studioEmail ?? "";

  if (loading) return <LoadingState label="Loading settings…" />;
  if (error || !data) return <ErrorState message={error || "Could not load settings."} onRetry={() => reload()} />;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setMessage("");
    try {
      await adminJson("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify({ studioEmail: email }),
      });
      setMessage("Settings saved.");
    } catch (err) {
      setSaveError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Settings" description="Studio configuration, website CMS tools, and authentication." />

      <SecurityPanel />

      <section className="mb-8">
        <h2 className="text-sm font-semibold text-white">Website content</h2>
        <p className="mt-1 text-sm text-white/45">
          Public marketing pages. Delivery ops stay in the main sidebar.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {adminWebsiteLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl border border-white/8 bg-elevated p-4 transition hover:border-white/16"
            >
              <p className="text-sm font-medium text-white">{item.label}</p>
              <p className="mt-1 text-[12px] text-white/45">{item.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid max-w-xl gap-4">
        <div className="rounded-xl border border-white/8 bg-elevated p-5 text-sm text-white/60">
          <p>{data.note}</p>
          <p className="mt-3">
            Signed in as <span className="text-white">{data.auth.sessionEmail}</span>
          </p>
          <p className="mt-1">
            Server auth:{" "}
            <span className={data.auth.configured ? "text-emerald-300" : "text-amber-200"}>
              {data.auth.configured ? "Supabase configured" : "not configured"}
            </span>
          </p>
          <p className="mt-1">
            Service role:{" "}
            <span className={data.auth.serviceRole ? "text-emerald-300" : "text-amber-200"}>
              {data.auth.serviceRole ? "available for seed & enquiries" : "missing"}
            </span>
          </p>
          <button
            type="button"
            className="mt-4 rounded-lg border border-white/12 px-3 py-2 text-[13px] text-white/80 hover:bg-white/5 disabled:opacity-50"
            disabled={seeding}
            onClick={() => {
              setSeeding(true);
              setSaveError("");
              setMessage("");
              void adminJson("/api/admin/seed", { method: "POST" })
                .then(() => setMessage("Catalog seeded into Supabase."))
                .catch((err) =>
                  setSaveError(err instanceof Error ? err.message : "Seed failed"),
                )
                .finally(() => setSeeding(false));
            }}
          >
            {seeding ? "Seeding…" : "Seed catalog into Supabase"}
          </button>
        </div>
        <div className="rounded-xl border border-white/8 bg-elevated p-5">
          <p className="text-sm font-medium text-white">Notifications</p>
          <p className="mt-1 text-sm text-white/50">
            Telegram alerts for new enquiries. Admin Panel notifications are unchanged.
          </p>
          <Link
            href="/admin/settings/notifications"
            className="mt-4 inline-flex rounded-lg border border-white/12 px-3 py-2 text-[13px] text-white/80 hover:bg-white/5"
          >
            Telegram
          </Link>
        </div>
        <form onSubmit={onSubmit} className="grid gap-4 rounded-xl border border-white/8 bg-elevated p-5">
          <Field label="Studio email" hint="Used as the default contact address in the CMS store.">
            <TextInput type="email" value={email} onChange={(e) => setEmailDraft(e.target.value)} />
          </Field>
          {saveError ? <p className="text-sm text-red-300">{saveError}</p> : null}
          {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
          <AdminButton type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </AdminButton>
        </form>
      </div>
    </div>
  );
}
