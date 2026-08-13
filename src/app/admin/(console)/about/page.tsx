"use client";

import { useState } from "react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ChipInput, Field, ListEditor, TextArea, TextInput } from "@/admin/ui/fields";
import { ImageField } from "@/admin/ui/ImageField";
import type { AboutContent } from "@/types/cms";

export default function AdminAboutPage() {
  const { data, error, loading, reload } = useAdminQuery<AboutContent>("/api/admin/about");
  const [draft, setDraft] = useState<AboutContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const form = draft ?? data;

  if (loading || !form) {
    if (error) return <ErrorState message={error} onRetry={() => reload()} />;
    return <LoadingState label="Loading about…" />;
  }

  function patch(partial: Partial<AboutContent>) {
    setDraft((current) => ({ ...(current ?? data!), ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setMessage("");
    try {
      await adminJson("/api/admin/about", { method: "PUT", body: JSON.stringify(form) });
      setMessage("About profile saved.");
    } catch (err) {
      setSaveError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="About" description="Profile photo, bio, skills, experience, and technologies." />
      <form onSubmit={onSubmit} className="grid max-w-3xl gap-4 rounded-xl border border-white/8 bg-elevated p-5">
        <ImageField label="Profile photo" value={form.portrait} onChange={(portrait) => patch({ portrait })} folder="profile" />
        <Field label="Portrait alt text">
          <TextInput value={form.portraitAlt} onChange={(e) => patch({ portraitAlt: e.target.value })} />
        </Field>
        <Field label="Name">
          <TextInput value={form.name} onChange={(e) => patch({ name: e.target.value })} />
        </Field>
        <Field label="Role">
          <TextInput value={form.role} onChange={(e) => patch({ role: e.target.value })} />
        </Field>
        <Field label="Headline">
          <TextInput
            value={form.headline}
            onChange={(e) => patch({ headline: e.target.value })}
            placeholder="Web Developer & Creator behind HelaCode."
          />
        </Field>
        <Field label="Based in">
          <TextInput value={form.basedIn} onChange={(e) => patch({ basedIn: e.target.value })} />
        </Field>
        <Field label="Availability">
          <TextInput
            value={form.availability}
            onChange={(e) => patch({ availability: e.target.value })}
            placeholder="Open for new website projects"
          />
        </Field>
        <Field label="What I do">
          <TextArea value={form.whatIDo} onChange={(e) => patch({ whatIDo: e.target.value })} />
        </Field>
        <Field label="Care about">
          <TextArea value={form.careAbout} onChange={(e) => patch({ careAbout: e.target.value })} />
        </Field>
        <Field label="Biography">
          <TextArea value={form.biography} onChange={(e) => patch({ biography: e.target.value })} />
        </Field>
        <Field label="Story lead">
          <TextArea value={form.lead} onChange={(e) => patch({ lead: e.target.value })} />
        </Field>
        <Field label="Story body">
          <TextArea value={form.body} onChange={(e) => patch({ body: e.target.value })} />
        </Field>
        <Field label="Personal story">
          <TextArea value={form.personal} onChange={(e) => patch({ personal: e.target.value })} />
        </Field>
        <Field label="Beyond the Web — title">
          <TextInput value={form.beyondWebTitle} onChange={(e) => patch({ beyondWebTitle: e.target.value })} />
        </Field>
        <Field label="Beyond the Web — lead">
          <TextArea value={form.beyondWebLead} onChange={(e) => patch({ beyondWebLead: e.target.value })} />
        </Field>
        <Field label="Beyond the Web — interests">
          <ChipInput values={form.beyondWebItems} onChange={(beyondWebItems) => patch({ beyondWebItems })} />
        </Field>
        <Field label="Technologies (published toolbox)">
          <ChipInput values={form.technologies} onChange={(technologies) => patch({ technologies })} />
        </Field>

        <div className="space-y-4 border-t border-white/8 pt-4">
          <h2 className="text-sm font-semibold text-white">Skills</h2>
          {form.skillGroups.map((group, index) => (
            <div key={group.id || index} className="rounded-lg border border-white/8 p-3">
              <Field label="Label">
                <TextInput
                  value={group.label}
                  onChange={(e) => {
                    const skillGroups = [...form.skillGroups];
                    skillGroups[index] = { ...group, label: e.target.value };
                    patch({ skillGroups });
                  }}
                />
              </Field>
              <div className="mt-3">
                <Field label="Summary">
                  <TextArea
                    value={group.summary}
                    onChange={(e) => {
                      const skillGroups = [...form.skillGroups];
                      skillGroups[index] = { ...group, summary: e.target.value };
                      patch({ skillGroups });
                    }}
                  />
                </Field>
              </div>
              <div className="mt-3">
                <Field label="Items">
                  <ListEditor
                    values={group.items}
                    onChange={(items) => {
                      const skillGroups = [...form.skillGroups];
                      skillGroups[index] = { ...group, items };
                      patch({ skillGroups });
                    }}
                  />
                </Field>
              </div>
              <button
                type="button"
                className="mt-2 text-[13px] text-red-300"
                onClick={() => patch({ skillGroups: form.skillGroups.filter((_, i) => i !== index) })}
              >
                Remove group
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-[13px] text-[#93c5fd]"
            onClick={() =>
              patch({
                skillGroups: [
                  ...form.skillGroups,
                  { id: `skill-${Date.now()}`, label: "", summary: "", items: [] },
                ],
              })
            }
          >
            + Add skill group
          </button>
        </div>

        <div className="space-y-4 border-t border-white/8 pt-4">
          <h2 className="text-sm font-semibold text-white">Experience</h2>
          {form.experience.map((entry, index) => (
            <div key={index} className="grid gap-3 rounded-lg border border-white/8 p-3 md:grid-cols-2">
              <Field label="Date">
                <TextInput
                  value={entry.date}
                  onChange={(e) => {
                    const experience = [...form.experience];
                    experience[index] = { ...entry, date: e.target.value };
                    patch({ experience });
                  }}
                />
              </Field>
              <Field label="Role">
                <TextInput
                  value={entry.role}
                  onChange={(e) => {
                    const experience = [...form.experience];
                    experience[index] = { ...entry, role: e.target.value };
                    patch({ experience });
                  }}
                />
              </Field>
              <Field label="Company">
                <TextInput
                  value={entry.company}
                  onChange={(e) => {
                    const experience = [...form.experience];
                    experience[index] = { ...entry, company: e.target.value };
                    patch({ experience });
                  }}
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="Description">
                  <TextArea
                    value={entry.description}
                    onChange={(e) => {
                      const experience = [...form.experience];
                      experience[index] = { ...entry, description: e.target.value };
                      patch({ experience });
                    }}
                  />
                </Field>
              </div>
              <button
                type="button"
                className="text-[13px] text-red-300"
                onClick={() => patch({ experience: form.experience.filter((_, i) => i !== index) })}
              >
                Remove chapter
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-[13px] text-[#93c5fd]"
            onClick={() =>
              patch({
                experience: [...form.experience, { date: "", role: "", company: "", description: "" }],
              })
            }
          >
            + Add experience
          </button>
        </div>

        {saveError ? <p className="text-sm text-red-300">{saveError}</p> : null}
        {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save about"}
        </AdminButton>
      </form>
    </div>
  );
}
