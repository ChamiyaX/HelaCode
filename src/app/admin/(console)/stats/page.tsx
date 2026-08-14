"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { AdminApiError, adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, Select, TextInput, Toggle } from "@/admin/ui/fields";
import { portfolioStatIcons, type PortfolioStat, type PortfolioStatIcon } from "@/lib/stats";

type StatsPayload = { stats: PortfolioStat[] };

export default function AdminStatsPage() {
  const { data, error, loading, reload, setData } = useAdminQuery<StatsPayload>("/api/admin/stats");
  const [draft, setDraft] = useState<PortfolioStat[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [saveError, setSaveError] = useState("");
  const stats = draft ?? data?.stats ?? [];

  if (loading && !data) return <LoadingState label="Loading statistics…" />;
  if ((error || !data) && !draft) {
    return <ErrorState message={error || "Could not load statistics."} onRetry={() => reload()} />;
  }

  function patch(index: number, partial: Partial<PortfolioStat>) {
    setDraft((current) => {
      const next = [...(current ?? data?.stats ?? [])];
      next[index] = { ...next[index], ...partial };
      return next;
    });
  }

  function move(index: number, direction: -1 | 1) {
    setDraft((current) => {
      const next = [...(current ?? data?.stats ?? [])];
      const target = index + direction;
      if (target < 0 || target >= next.length) return next;
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((item, order) => ({ ...item, sortOrder: order + 1 }));
    });
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setSaveError("");
    setMessage("");
    try {
      const result = await adminJson<StatsPayload & { message?: string }>("/api/admin/stats", {
        method: "PUT",
        body: JSON.stringify({ stats }),
      });
      setDraft(result.stats);
      setData(result);
      setMessage(result.message || "Statistics updated successfully.");
    } catch (err) {
      setSaveError(err instanceof AdminApiError || err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Portfolio Stats"
        description="These numbers appear on the homepage. Edit them anytime — no code change needed."
      />
      <form onSubmit={onSubmit} className="grid max-w-3xl gap-4">
        {stats.map((item, index) => (
          <article key={item.key} className="rounded-xl border border-white/8 bg-elevated p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-white/40">{item.key}</p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  className="rounded-md p-1.5 text-white/50 hover:bg-white/5 hover:text-white disabled:opacity-30"
                  onClick={() => move(index, -1)}
                  disabled={index === 0}
                  aria-label="Move up"
                >
                  <ChevronUp className="size-4" />
                </button>
                <button
                  type="button"
                  className="rounded-md p-1.5 text-white/50 hover:bg-white/5 hover:text-white disabled:opacity-30"
                  onClick={() => move(index, 1)}
                  disabled={index === stats.length - 1}
                  aria-label="Move down"
                >
                  <ChevronDown className="size-4" />
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Label">
                <TextInput value={item.label} onChange={(event) => patch(index, { label: event.target.value })} required />
              </Field>
              <Field label="Value">
                <TextInput value={item.value} onChange={(event) => patch(index, { value: event.target.value })} required={item.enabled} />
              </Field>
              <Field label="Suffix" hint="Shown after the number, e.g. + or + Years or ★">
                <TextInput value={item.suffix} onChange={(event) => patch(index, { suffix: event.target.value })} />
              </Field>
              <Field label="Icon">
                <Select
                  value={item.icon}
                  onChange={(event) => patch(index, { icon: event.target.value as PortfolioStatIcon })}
                >
                  {portfolioStatIcons.map((icon) => (
                    <option key={icon.id} value={icon.id}>
                      {icon.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div className="mt-4">
              <Toggle
                checked={item.enabled}
                onChange={(enabled) => patch(index, { enabled })}
                label={item.enabled ? "Visible on the website" : "Hidden on the website"}
              />
            </div>
          </article>
        ))}
        {saveError ? <p className="text-sm text-red-300">{saveError}</p> : null}
        {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
        <AdminButton type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save statistics"}
        </AdminButton>
      </form>
    </div>
  );
}
