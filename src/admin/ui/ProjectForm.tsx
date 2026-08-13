"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { AdminButton } from "@/admin/ui/chrome";
import { ChipInput, Field, Select, TextArea, TextInput, Toggle } from "@/admin/ui/fields";
import { ImageField } from "@/admin/ui/ImageField";
import { projectCategories } from "@/lib/projects";
import type { ProjectLayout, ProjectScreenshot, WebsiteProject } from "@/types/content";

const layouts: ProjectLayout[] = ["immersive", "editorial", "split", "minimal"];

export function ProjectForm({
  initial,
  slug,
}: {
  initial: WebsiteProject;
  slug?: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function patch(partial: Partial<WebsiteProject>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (slug) {
        await adminJson(`/api/admin/projects/${slug}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
        router.push("/admin/projects");
      } else {
        const created = await adminJson<WebsiteProject>("/api/admin/projects", {
          method: "POST",
          body: JSON.stringify(form),
        });
        router.push(`/admin/projects/${created.slug}`);
      }
    } catch (err) {
      setError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-4xl gap-6">
      <section className="grid gap-4 rounded-xl border border-white/8 bg-elevated p-5 md:grid-cols-2">
        <Field label="Project title">
          <TextInput required value={form.title} onChange={(e) => patch({ title: e.target.value })} />
        </Field>
        <Field label="Slug">
          <TextInput value={form.slug} onChange={(e) => patch({ slug: e.target.value })} placeholder="work-01" />
        </Field>
        <Field label="Category">
          <TextInput
            list="work-categories"
            value={form.category}
            onChange={(e) => patch({ category: e.target.value })}
            placeholder="Website"
          />
          <datalist id="work-categories">
            {projectCategories.map((category) => (
              <option key={category} value={category} />
            ))}
          </datalist>
        </Field>
        <Field label="Year">
          <TextInput
            type="number"
            value={form.year ?? ""}
            onChange={(e) => patch({ year: e.target.value ? Number(e.target.value) : null })}
            placeholder="Leave blank until known"
          />
        </Field>
        <Field label="Status">
          <Select
            value={form.status}
            onChange={(e) => patch({ status: e.target.value as WebsiteProject["status"] })}
          >
            {["Concept", "In Progress", "Completed", "Experiment"].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </Select>
        </Field>
        <Field label="Display order">
          <TextInput
            type="number"
            min={1}
            value={form.displayOrder}
            onChange={(e) => patch({ displayOrder: Number(e.target.value) || 0 })}
          />
        </Field>
        <div className="md:col-span-2">
          <Field label="Short description">
            <TextArea value={form.excerpt} onChange={(e) => patch({ excerpt: e.target.value })} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="Full description">
            <TextArea value={form.overview} onChange={(e) => patch({ overview: e.target.value })} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <ImageField
            label="Preview image"
            value={form.cover}
            onChange={(cover) => patch({ cover })}
            folder="projects"
          />
        </div>
        <Field label="Live website URL">
          <TextInput
            value={form.liveUrl ?? ""}
            onChange={(e) => patch({ liveUrl: e.target.value || undefined })}
            placeholder="https://"
          />
        </Field>
        <Field label="GitHub URL">
          <TextInput
            value={form.githubUrl ?? ""}
            onChange={(e) => patch({ githubUrl: e.target.value || undefined })}
            placeholder="https://github.com/…"
          />
        </Field>
        <Field label="Project / case study URL">
          <TextInput
            value={form.projectUrl ?? ""}
            onChange={(e) => patch({ projectUrl: e.target.value || undefined })}
            placeholder="Optional external URL"
          />
        </Field>
        <Field label="Layout">
          <Select value={form.layout} onChange={(e) => patch({ layout: e.target.value as ProjectLayout })}>
            {layouts.map((layout) => (
              <option key={layout}>{layout}</option>
            ))}
          </Select>
        </Field>
        <div className="flex flex-col gap-3 md:col-span-2">
          <Toggle checked={form.featured} onChange={(featured) => patch({ featured })} label="Featured" />
          <Toggle checked={form.published} onChange={(published) => patch({ published })} label="Published" />
        </div>
        <div className="md:col-span-2">
          <Field label="Technologies">
            <ChipInput values={form.technologies} onChange={(technologies) => patch({ technologies })} />
          </Field>
        </div>
      </section>

      <section className="grid gap-4 rounded-xl border border-white/8 bg-elevated p-5">
        <h2 className="text-sm font-semibold text-white">Gallery images</h2>
        {form.screenshots.map((shot, index) => (
          <div key={index} className="grid gap-3 rounded-lg border border-white/8 p-3 md:grid-cols-2">
            <ImageField
              label="Image"
              folder="projects"
              value={shot.src}
              onChange={(src) => {
                const screenshots = [...form.screenshots];
                screenshots[index] = { ...shot, src };
                patch({ screenshots });
              }}
            />
            <div className="space-y-3">
              <Field label="Alt">
                <TextInput
                  value={shot.alt}
                  onChange={(e) => {
                    const screenshots = [...form.screenshots];
                    screenshots[index] = { ...shot, alt: e.target.value };
                    patch({ screenshots });
                  }}
                />
              </Field>
              <Field label="Caption">
                <TextInput
                  value={shot.caption ?? ""}
                  onChange={(e) => {
                    const screenshots = [...form.screenshots];
                    screenshots[index] = { ...shot, caption: e.target.value };
                    patch({ screenshots });
                  }}
                />
              </Field>
              <button
                type="button"
                className="text-[13px] text-red-300"
                onClick={() => patch({ screenshots: form.screenshots.filter((_, i) => i !== index) })}
              >
                Remove image
              </button>
            </div>
          </div>
        ))}
        <button
          type="button"
          className="text-[13px] text-[#93c5fd]"
          onClick={() =>
            patch({
              screenshots: [...form.screenshots, { src: "", alt: "", caption: "" } satisfies ProjectScreenshot],
            })
          }
        >
          + Add gallery image
        </button>
      </section>

      {error ? <p className="text-sm text-red-300">{error}</p> : null}
      <div className="flex gap-2">
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : slug ? "Save work" : "Create work"}
        </AdminButton>
        <AdminButton href="/admin/projects" variant="ghost">
          Cancel
        </AdminButton>
      </div>
    </form>
  );
}
