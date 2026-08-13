"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { AdminButton } from "@/admin/ui/chrome";
import { ChipInput, Field, ListEditor, Select, TextArea, TextInput, Toggle } from "@/admin/ui/fields";
import { ImageField } from "@/admin/ui/ImageField";
import { demoCategories } from "@/lib/demos";
import type { WebsiteDemo } from "@/types/content";

export function DemoForm({ initial, slug }: { initial: WebsiteDemo; slug?: string }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function patch(partial: Partial<WebsiteDemo>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (slug) {
        await adminJson(`/api/admin/demos/${slug}`, { method: "PUT", body: JSON.stringify(form) });
        router.push("/admin/demos");
      } else {
        const created = await adminJson<WebsiteDemo>("/api/admin/demos", {
          method: "POST",
          body: JSON.stringify(form),
        });
        router.push(`/admin/demos/${created.slug}`);
      }
    } catch (err) {
      setError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-4xl gap-4 rounded-xl border border-white/8 bg-elevated p-5 md:grid-cols-2">
      <Field label="Name">
        <TextInput required value={form.name} onChange={(e) => patch({ name: e.target.value })} />
      </Field>
      <Field label="Slug">
        <TextInput value={form.slug} onChange={(e) => patch({ slug: e.target.value })} />
      </Field>
      <Field label="Category">
        <Select value={form.category} onChange={(e) => patch({ category: e.target.value as WebsiteDemo["category"] })}>
          {demoCategories.map((category) => (
            <option key={category}>{category}</option>
          ))}
        </Select>
      </Field>
      <Field label="Price">
        <TextInput
          type="number"
          value={form.startingPrice ?? ""}
          onChange={(e) =>
            patch({ startingPrice: e.target.value === "" ? null : Number(e.target.value) })
          }
          placeholder="Leave empty for on request"
        />
      </Field>
      <Field label="Currency">
        <TextInput value={form.currency} onChange={(e) => patch({ currency: e.target.value })} />
      </Field>
      <Field label="Live URL">
        <TextInput
          value={form.liveUrl ?? ""}
          onChange={(e) => patch({ liveUrl: e.target.value || undefined })}
          placeholder="https://"
        />
      </Field>
      <div className="md:col-span-2">
        <Field label="Excerpt">
          <TextArea value={form.excerpt} onChange={(e) => patch({ excerpt: e.target.value })} />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="Concept">
          <TextArea value={form.concept} onChange={(e) => patch({ concept: e.target.value })} />
        </Field>
      </div>
      <div className="md:col-span-2">
        <ImageField label="Preview" value={form.preview} onChange={(preview) => patch({ preview })} folder="demos" />
      </div>
      <div className="md:col-span-2">
        <Toggle checked={form.featured} onChange={(featured) => patch({ featured })} label="Featured demo" />
      </div>
      <div className="md:col-span-2">
        <Field label="Features">
          <ListEditor values={form.features} onChange={(features) => patch({ features })} placeholder="Add feature" />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="Technologies">
          <ChipInput values={form.technologies} onChange={(technologies) => patch({ technologies })} />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="Included">
          <ListEditor values={form.included} onChange={(included) => patch({ included })} />
        </Field>
      </div>
      <div className="md:col-span-2">
        <Field label="Customization">
          <ListEditor values={form.customization} onChange={(customization) => patch({ customization })} />
        </Field>
      </div>
      {error ? <p className="md:col-span-2 text-sm text-red-300">{error}</p> : null}
      <div className="flex gap-2 md:col-span-2">
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : slug ? "Save demo" : "Create demo"}
        </AdminButton>
        <AdminButton href="/admin/demos" variant="ghost">
          Cancel
        </AdminButton>
      </div>
    </form>
  );
}
