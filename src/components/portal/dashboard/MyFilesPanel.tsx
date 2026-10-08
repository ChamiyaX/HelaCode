"use client";

import { useState } from "react";
import { PortalEmpty, PortalSection } from "@/components/portal/dashboard/PortalSection";
import {
  clientFileCategories,
  fileCategoryLabels,
  type ProjectFileRecord,
} from "@/lib/files/types";

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function MyFilesPanel({ initialFiles }: { initialFiles: ProjectFileRecord[] }) {
  const [files, setFiles] = useState(initialFiles);
  const [category, setCategory] = useState<string>("logo");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string | null>(null);

  async function reload() {
    const response = await fetch("/api/portal/files", { credentials: "same-origin" });
    const data = (await response.json().catch(() => [])) as ProjectFileRecord[] | { error?: string };
    if (!response.ok || !Array.isArray(data)) {
      throw new Error(!Array.isArray(data) && data.error ? data.error : "Could not refresh files.");
    }
    setFiles(data);
  }

  async function onUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const input = form.elements.namedItem("file") as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("category", category);
      const response = await fetch("/api/portal/files", {
        method: "POST",
        body,
        credentials: "same-origin",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Upload failed.");
      form.reset();
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function onRemove(id: string) {
    if (!window.confirm("Remove this file from your project?")) return;
    setRemoving(id);
    setError("");
    try {
      const response = await fetch(`/api/portal/files/${id}`, {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not remove file.");
      await reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove file.");
    } finally {
      setRemoving(null);
    }
  }

  return (
    <PortalSection id="files" title="Files">
      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-cool">
        Upload logos, documents, and references for this project. Files stay private to you and HelaCode.
      </p>
      <form
        onSubmit={onUpload}
        className="mb-5 grid gap-3 rounded-2xl border border-white/[0.06] bg-elevated/50 p-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
      >
        <label className="block text-[0.7rem] uppercase tracking-[0.14em] text-cool">
          Category
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-soft"
          >
            {clientFileCategories.map((value) => (
              <option key={value} value={value}>
                {fileCategoryLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[0.7rem] uppercase tracking-[0.14em] text-cool sm:min-w-[200px]">
          File
          <input
            name="file"
            type="file"
            required
            className="mt-2 block w-full text-sm text-cool file:mr-3 file:rounded-full file:border-0 file:bg-maroon file:px-4 file:py-2 file:text-sm file:text-soft"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-maroon px-5 text-sm text-soft transition hover:bg-crimson disabled:opacity-50"
        >
          {busy ? "Uploading…" : "Upload"}
        </button>
      </form>
      <p className="mb-4 text-xs leading-relaxed text-muted">
        Upload logos, images, documents, content, or reference files for this project only. Max 12MB. Downloads are
        secured to your signed-in project — bank or card details are never stored here.
      </p>
      {error ? <p className="mb-4 text-sm text-red-300">{error}</p> : null}

      {files.length === 0 ? (
        <PortalEmpty>
          No files yet. Upload brand assets above, or wait for HelaCode to share design previews and deliverables.
        </PortalEmpty>
      ) : (
        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06] bg-elevated/40">
          {files.map((file) => (
            <li key={file.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="truncate text-sm text-soft">{file.name}</p>
                <p className="mt-1 text-sm text-cool">
                  {file.categoryLabel} · {file.uploadedBy === "client" ? "You" : "HelaCode"} · {file.sizeLabel} ·{" "}
                  {formatDate(file.createdAt)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`/api/portal/files/${file.id}/download`}
                  className="inline-flex min-h-11 items-center rounded-full border border-gold/30 px-4 text-sm text-gold transition hover:bg-gold/10 hover:text-soft"
                >
                  Download
                </a>
                {file.uploadedBy === "client" ? (
                  <button
                    type="button"
                    disabled={removing === file.id}
                    onClick={() => void onRemove(file.id)}
                    className="inline-flex min-h-11 items-center rounded-full border border-white/10 px-4 text-sm text-cool transition hover:border-red-300/40 hover:text-red-300 disabled:opacity-50"
                  >
                    {removing === file.id ? "Removing…" : "Remove"}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </PortalSection>
  );
}
