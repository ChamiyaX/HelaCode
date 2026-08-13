"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { AdminButton } from "@/admin/ui/chrome";
import { Field, ListEditor, TextArea, TextInput, Toggle } from "@/admin/ui/fields";
import type { WebsitePackage } from "@/types/content";

export function PackageForm({ initial, slug }: { initial: WebsitePackage; slug?: string }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const customPrice = form.price === null;

  function patch(partial: Partial<WebsitePackage>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (slug) {
        await adminJson(`/api/admin/packages/${slug}`, { method: "PUT", body: JSON.stringify(form) });
        router.push("/admin/packages");
      } else {
        const created = await adminJson<WebsitePackage>("/api/admin/packages", {
          method: "POST",
          body: JSON.stringify(form),
        });
        router.push(`/admin/packages/${created.slug}`);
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
      <Field label="Description">
        <TextArea value={form.description} onChange={(e) => patch({ description: e.target.value })} />
      </Field>
      <Toggle
        checked={customPrice}
        onChange={(custom) => patch({ price: custom ? null : 0 })}
        label="Custom / quote pricing"
      />
      {!customPrice ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Price">
            <TextInput
              type="number"
              value={form.price ?? 0}
              onChange={(e) => patch({ price: Number(e.target.value) })}
            />
          </Field>
          <Field label="Currency">
            <TextInput value={form.currency} onChange={(e) => patch({ currency: e.target.value })} />
          </Field>
        </div>
      ) : null}
      <Field label="Delivery">
        <TextInput value={form.deliveryTime} onChange={(e) => patch({ deliveryTime: e.target.value })} />
      </Field>
      <Field label="Revisions">
        <TextInput value={form.revisions} onChange={(e) => patch({ revisions: e.target.value })} />
      </Field>
      <Field label="Support">
        <TextInput value={form.support} onChange={(e) => patch({ support: e.target.value })} />
      </Field>
      <Field label="Ideal for">
        <TextInput value={form.idealFor} onChange={(e) => patch({ idealFor: e.target.value })} />
      </Field>
      <Field label="CTA label">
        <TextInput value={form.ctaLabel} onChange={(e) => patch({ ctaLabel: e.target.value })} />
      </Field>
      <Toggle
        checked={form.recommended}
        onChange={(recommended) => patch({ recommended })}
        label="Recommended package"
      />
      <Field label="Features">
        <ListEditor values={form.features} onChange={(features) => patch({ features })} placeholder="Add feature" />
      </Field>
      <Field label="Limitations">
        <ListEditor values={form.limitations} onChange={(limitations) => patch({ limitations })} />
      </Field>
      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      <div className="flex gap-2">
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : slug ? "Save package" : "Create package"}
        </AdminButton>
        <AdminButton href="/admin/packages" variant="ghost">
          Cancel
        </AdminButton>
      </div>
    </form>
  );
}
