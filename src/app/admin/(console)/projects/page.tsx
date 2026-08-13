"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";
import type { WebsiteProject } from "@/types/content";

export default function AdminProjectsPage() {
  const { data, error, loading, reload } = useAdminQuery<WebsiteProject[]>("/api/admin/projects");
  const [pending, setPending] = useState<WebsiteProject | null>(null);
  const [busy, setBusy] = useState(false);

  const works = useMemo(
    () =>
      [...(data ?? [])].sort(
        (a, b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title),
      ),
    [data],
  );

  async function patch(slug: string, body: Partial<Pick<WebsiteProject, "published" | "featured">>) {
    setBusy(true);
    try {
      await adminJson(`/api/admin/projects/${slug}`, { method: "PATCH", body: JSON.stringify(body) });
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function duplicate(slug: string) {
    setBusy(true);
    try {
      await adminJson(`/api/admin/projects/${slug}/duplicate`, { method: "POST" });
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function move(slug: string, direction: -1 | 1) {
    const index = works.findIndex((item) => item.slug === slug);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= works.length) return;
    const slugs = works.map((item) => item.slug);
    const [removed] = slugs.splice(index, 1);
    slugs.splice(next, 0, removed);
    setBusy(true);
    try {
      await adminJson("/api/admin/projects/reorder", { method: "POST", body: JSON.stringify({ slugs }) });
      await reload();
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <LoadingState label="Loading works…" />;
  if (error || !data) return <ErrorState message={error || "Could not load works."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title="My Works"
        description="Temporary placeholders are listed here. Replace titles, images, and URLs — the public site updates automatically."
        action={<AdminButton href="/admin/projects/new">Add work</AdminButton>}
      />
      {works.length === 0 ? (
        <EmptyState
          title="No works"
          body="Add the first portfolio item."
          action={<AdminButton href="/admin/projects/new">Add work</AdminButton>}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/8">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-elevated text-[12px] uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Published</th>
                <th className="px-4 py-3 font-medium">Featured</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 bg-graphite">
              {works.map((project, index) => (
                <tr key={project.slug} className="hover:bg-white/3">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="min-h-8 min-w-8 text-white/50 hover:text-white disabled:opacity-30"
                        disabled={busy || index === 0}
                        onClick={() => void move(project.slug, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="min-h-8 min-w-8 text-white/50 hover:text-white disabled:opacity-30"
                        disabled={busy || index === works.length - 1}
                        onClick={() => void move(project.slug, 1)}
                      >
                        ↓
                      </button>
                      <span className="w-6 text-center text-white/45">{index + 1}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/projects/${project.slug}`} className="font-medium text-white hover:underline">
                      {project.title}
                    </Link>
                    <p className="text-[12px] text-white/35">{project.slug}</p>
                  </td>
                  <td className="px-4 py-3 text-white/65">{project.category}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="text-[13px] text-[#93c5fd] disabled:opacity-40"
                      disabled={busy}
                      onClick={() => void patch(project.slug, { published: !project.published })}
                    >
                      {project.published ? "Published" : "Unpublished"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      className="text-[13px] text-[#93c5fd] disabled:opacity-40"
                      disabled={busy}
                      onClick={() => void patch(project.slug, { featured: !project.featured })}
                    >
                      {project.featured ? "Featured" : "—"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex flex-wrap justify-end gap-3">
                      <Link href={`/admin/projects/${project.slug}`} className="text-[13px] text-[#93c5fd]">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="text-[13px] text-[#93c5fd] disabled:opacity-40"
                        disabled={busy}
                        onClick={() => void duplicate(project.slug)}
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        className="text-[13px] text-red-300"
                        onClick={() => setPending(project)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ConfirmDialog
        open={Boolean(pending)}
        title="Delete work"
        body={`Delete “${pending?.title}”? This cannot be undone.`}
        busy={busy}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          setBusy(true);
          void adminJson(`/api/admin/projects/${pending.slug}`, { method: "DELETE" })
            .then(() => {
              setPending(null);
              void reload();
            })
            .finally(() => setBusy(false));
        }}
      />
    </div>
  );
}
