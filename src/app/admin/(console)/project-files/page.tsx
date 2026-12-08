"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList, AdminTextAction } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, Select } from "@/admin/ui/fields";
import {
  adminFileCategories,
  fileCategoryLabels,
  type FileVisibility,
  type ProjectFileOption,
  type ProjectFileRecord,
} from "@/lib/files/types";

export default function AdminProjectFilesPage() {
  const projects = useAdminQuery<ProjectFileOption[]>("/api/admin/project-files?projects=1");
  const [filterProjectId, setFilterProjectId] = useState("");
  const filesUrl = filterProjectId
    ? `/api/admin/project-files?projectId=${encodeURIComponent(filterProjectId)}`
    : "/api/admin/project-files";
  const files = useAdminQuery<ProjectFileRecord[]>(filesUrl);

  const [projectId, setProjectId] = useState("");
  const [category, setCategory] = useState<string>("design_preview");
  const [visibility, setVisibility] = useState<FileVisibility>("client");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  const selected = useMemo(
    () => (projects.data ?? []).find((item) => item.id === projectId),
    [projects.data, projectId],
  );

  if (projects.loading) return <LoadingState label="Loading projects…" />;
  if (projects.error || !projects.data) {
    return (
      <ErrorState message={projects.error || "Could not load projects."} onRetry={() => void projects.reload()} />
    );
  }

  async function onUpload(event: React.FormEvent) {
    event.preventDefault();
    if (!file || !projectId) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      body.append("projectId", projectId);
      body.append("category", category);
      body.append("visibility", visibility);
      await adminJson<ProjectFileRecord>("/api/admin/project-files", { method: "POST", body });
      setFile(null);
      await files.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm("Delete this file from storage and the project?")) return;
    setDeleting(id);
    try {
      await adminJson(`/api/admin/project-files/${id}`, { method: "DELETE" });
      await files.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div>
      <PageHeader
        title="Project Files"
        description="Private Supabase Storage for each client project. Downloads go through the admin API — files are never public."
      />

      <form
        onSubmit={onUpload}
        className="mb-8 grid gap-4 rounded-xl border border-white/8 bg-elevated p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <Field label="Project">
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)} required>
            <option value="">Select a project…</option>
            {projects.data.map((project) => (
              <option key={project.id} value={project.id}>
                {project.reference} · {project.projectName} · {project.clientName}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Category">
          <Select value={category} onChange={(event) => setCategory(event.target.value)}>
            {adminFileCategories.map((value) => (
              <option key={value} value={value}>
                {fileCategoryLabels[value]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Visibility" hint="Client = appears in portal My Files. Admin = studio only.">
          <Select
            value={visibility}
            onChange={(event) => setVisibility(event.target.value as FileVisibility)}
          >
            <option value="client">Visible to client</option>
            <option value="admin">Admin only</option>
          </Select>
        </Field>
        <Field label="File">
          <input
            type="file"
            required
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            className="block w-full text-sm text-white/70 file:mr-3 file:rounded-lg file:border-0 file:bg-maroon file:px-3 file:py-2 file:text-sm file:text-white"
          />
        </Field>
        <div className="flex items-end gap-3 sm:col-span-2 lg:col-span-2">
          <AdminButton type="submit" disabled={busy || !projectId || !file}>
            {busy ? "Uploading…" : "Upload file"}
          </AdminButton>
          {selected ? (
            <p className="text-[12px] text-white/40">
              Path prefix: {selected.reference} · max 12MB
            </p>
          ) : null}
        </div>
        {error ? <p className="text-sm text-red-300 sm:col-span-2 lg:col-span-3">{error}</p> : null}
      </form>

      <div className="mb-4 flex flex-wrap items-end gap-3">
        <Field label="Filter by project">
          <Select
            value={filterProjectId}
            onChange={(event) => setFilterProjectId(event.target.value)}
            className="min-w-[240px]"
          >
            <option value="">All projects</option>
            {projects.data.map((project) => (
              <option key={project.id} value={project.id}>
                {project.reference} · {project.projectName}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {files.loading ? (
        <LoadingState label="Loading files…" />
      ) : files.error || !files.data ? (
        <ErrorState message={files.error || "Could not load files."} onRetry={() => void files.reload()} />
      ) : files.data.length === 0 ? (
        <EmptyState title="No project files yet" body="Upload design previews, deliverables, invoices, or quotation PDFs." />
      ) : (
        <AdminResponsiveList
          rows={files.data}
          rowKey={(item) => item.id}
          mobileTitle={(item) => <span className="break-words">{item.name}</span>}
          mobileAside={(item) => (
            <span className="text-[11px] text-white/45">
              {item.visibility === "admin" ? "Admin only" : "Client visible"}
            </span>
          )}
          columns={[
            {
              id: "file",
              header: "File",
              cell: (item) => (
                <>
                  <p className="text-white">{item.name}</p>
                  <p className="text-[11px] text-white/35">
                    {item.visibility === "admin" ? "Admin only" : "Client visible"}
                  </p>
                </>
              ),
            },
            {
              id: "project",
              header: "Project",
              mobileLabel: "Project",
              cell: (item) => (
                <div className="text-white/65">
                  <p>{item.projectName || "—"}</p>
                  <p className="font-mono text-[11px] text-white/35">{item.projectReference}</p>
                </div>
              ),
            },
            {
              id: "category",
              header: "Category",
              mobileLabel: "Category",
              cell: (item) => <span className="text-white/65">{item.categoryLabel}</span>,
            },
            {
              id: "size",
              header: "Size",
              mobileLabel: "Size",
              cell: (item) => <span className="text-white/55">{item.sizeLabel}</span>,
            },
            {
              id: "by",
              header: "By",
              mobileLabel: "By",
              cell: (item) => <span className="text-white/55">{item.uploadedBy}</span>,
            },
            {
              id: "uploaded",
              header: "Uploaded",
              mobileLabel: "Uploaded",
              cell: (item) => <span className="text-white/45">{formatDate(item.createdAt)}</span>,
            },
          ]}
          actions={(item) => (
            <>
              {/* API download route: use a plain anchor so the browser handles the file response. */}
              <a
                href={`/api/admin/project-files/${item.id}/download`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-[13px] font-medium text-[#93c5fd] hover:text-white"
              >
                Download
              </a>
              <AdminTextAction
                danger
                disabled={deleting === item.id}
                onClick={() => void onDelete(item.id)}
              >
                Delete
              </AdminTextAction>
              {item.projectId ? (
                <Link
                  href={`/admin/client-projects/${item.projectId}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-[13px] text-white/45 hover:text-white/70"
                >
                  Project
                </Link>
              ) : null}
            </>
          )}
        />
      )}
    </div>
  );
}
