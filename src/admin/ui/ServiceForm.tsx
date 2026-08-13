"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { AdminButton } from "@/admin/ui/chrome";
import { Field, TextArea, TextInput } from "@/admin/ui/fields";
import type { StudioService } from "@/types/content";

export function ServiceForm({ initial, slug }: { initial: StudioService; slug?: string }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function patch(partial: Partial<StudioService>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (slug) {
        await adminJson(`/api/admin/services/${slug}`, { method: "PUT", body: JSON.stringify(form) });
        router.push("/admin/services");
      } else {
        const created = await adminJson<StudioService>("/api/admin/services", {
          method: "POST",
          body: JSON.stringify(form),
        });
        router.push(`/admin/services/${created.slug}`);
      }
    } catch (err) {
      setError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-3xl gap-4 rounded-xl border border-white/8 bg-elevated p-5">
      <Field label="Name">
        <TextInput required value={form.name} onChange={(e) => patch({ name: e.target.value })} />
      </Field>
      <Field label="Slug">
        <TextInput value={form.slug} onChange={(e) => patch({ slug: e.target.value })} />
      </Field>
      <Field label="What">
        <TextArea value={form.what} onChange={(e) => patch({ what: e.target.value })} />
      </Field>
      <Field label="Who">
        <TextArea value={form.who} onChange={(e) => patch({ who: e.target.value })} />
      </Field>
      <Field label="Gets">
        <TextArea value={form.gets} onChange={(e) => patch({ gets: e.target.value })} />
      </Field>
      <Field label="Why">
        <TextArea value={form.why} onChange={(e) => patch({ why: e.target.value })} />
      </Field>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      <div className="flex gap-2">
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : slug ? "Save service" : "Create service"}
        </AdminButton>
        <AdminButton href="/admin/services" variant="ghost">
          Cancel
        </AdminButton>
      </div>
    </form>
  );
}
