"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList, AdminTextAction } from "@/admin/ui/AdminResponsiveList";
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
        title="Portfolio (Work)"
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
        <AdminResponsiveList
          rows={works}
          rowKey={(project) => project.slug}
          mobileTitle={(project) => (
            <>
              <span className="block">{project.title}</span>
              <span className="mt-0.5 block text-[12px] font-normal text-white/35">{project.slug}</span>
            </>
          )}
          mobileHref={(project) => `/admin/projects/${project.slug}`}
          mobileAside={(project) => (
            <span className="text-[11px] font-medium text-gold">
              {project.published ? "Published" : "Unpublished"}
            </span>
          )}
          columns={[
            {
              id: "order",
              header: "Order",
              mobileLabel: "Order",
              cell: (project) => {
                const index = works.findIndex((item) => item.slug === project.slug);
                return (
                  <div className="flex items-center justify-end gap-1 md:justify-start">
                    <button
                      type="button"
                      className="min-h-11 min-w-11 text-white/50 hover:text-white disabled:opacity-30"
                      disabled={busy || index === 0}
                      onClick={() => void move(project.slug, -1)}
                      aria-label={`Move ${project.title} up`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="min-h-11 min-w-11 text-white/50 hover:text-white disabled:opacity-30"
                      disabled={busy || index === works.length - 1}
                      onClick={() => void move(project.slug, 1)}
                      aria-label={`Move ${project.title} down`}
                    >
                      ↓
                    </button>
                    <span className="w-6 text-center text-white/45">{index + 1}</span>
                  </div>
                );
              },
            },
            {
              id: "title",
              header: "Title",
              cell: (project) => (
                <>
                  <Link
                    href={`/admin/projects/${project.slug}`}
                    className="inline-flex min-h-11 items-center font-medium text-white hover:underline"
                  >
                    {project.title}
                  </Link>
                  <p className="text-[12px] text-white/35">{project.slug}</p>
                </>
              ),
            },
            {
              id: "category",
              header: "Category",
              mobileLabel: "Category",
              cell: (project) => <span className="text-white/65">{project.category}</span>,
            },
            {
              id: "published",
              header: "Published",
              mobileLabel: "Published",
              cell: (project) => (
                <AdminTextAction
                  disabled={busy}
                  onClick={() => void patch(project.slug, { published: !project.published })}
                >
                  {project.published ? "Published" : "Unpublished"}
                </AdminTextAction>
              ),
            },
            {
              id: "featured",
              header: "Featured",
              mobileLabel: "Featured",
              cell: (project) => (
                <AdminTextAction
                  disabled={busy}
                  onClick={() => void patch(project.slug, { featured: !project.featured })}
                >
                  {project.featured ? "Featured" : "—"}
                </AdminTextAction>
              ),
            },
          ]}
          actions={(project) => (
            <>
              <Link
                href={`/admin/projects/${project.slug}`}
                className="inline-flex min-h-11 min-w-11 items-center justify-center px-2 text-[13px] font-medium text-[#93c5fd] hover:text-white"
              >
                Edit
              </Link>
              <AdminTextAction disabled={busy} onClick={() => void duplicate(project.slug)}>
                Duplicate
              </AdminTextAction>
              <AdminTextAction danger onClick={() => setPending(project)}>
                Delete
              </AdminTextAction>
            </>
          )}
        />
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
