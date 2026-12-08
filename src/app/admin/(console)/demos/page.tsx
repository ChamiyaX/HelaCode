"use client";

import Link from "next/link";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatMoney } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList, AdminTextAction } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";
import type { WebsiteDemo } from "@/types/content";

export default function AdminDemosPage() {
  const { data, error, loading, reload } = useAdminQuery<WebsiteDemo[]>("/api/admin/demos");
  const [pending, setPending] = useState<WebsiteDemo | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingState label="Loading demos…" />;
  if (error || !data) return <ErrorState message={error || "Could not load demos."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title="Demo Websites"
        description="Premade sites, previews, pricing, and featured status."
        action={<AdminButton href="/admin/demos/new">Add demo</AdminButton>}
      />
      {data.length === 0 ? (
        <EmptyState title="No demos" body="Add a premade website to the showroom." action={<AdminButton href="/admin/demos/new">Add demo</AdminButton>} />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(demo) => demo.slug}
          mobileTitle={(demo) => demo.name}
          mobileHref={(demo) => `/admin/demos/${demo.slug}`}
          mobileAside={(demo) =>
            demo.featured ? <span className="text-[11px] font-medium text-gold">Featured</span> : null
          }
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (demo) => (
                <Link
                  href={`/admin/demos/${demo.slug}`}
                  className="inline-flex min-h-11 items-center font-medium text-white hover:underline"
                >
                  {demo.name}
                </Link>
              ),
            },
            {
              id: "category",
              header: "Category",
              mobileLabel: "Category",
              cell: (demo) => <span className="text-white/65">{demo.category}</span>,
            },
            {
              id: "price",
              header: "Price",
              mobileLabel: "Price",
              cell: (demo) => (
                <span className="text-white/65">{formatMoney(demo.startingPrice, demo.currency)}</span>
              ),
            },
            {
              id: "featured",
              header: "Featured",
              cell: (demo) => <span className="text-white/65">{demo.featured ? "Yes" : "—"}</span>,
            },
          ]}
          actions={(demo) => (
            <AdminTextAction danger onClick={() => setPending(demo)}>
              Delete
            </AdminTextAction>
          )}
        />
      )}
      <ConfirmDialog
        open={Boolean(pending)}
        title="Delete demo"
        body={`Delete “${pending?.name}”?`}
        busy={busy}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          setBusy(true);
          void adminJson(`/api/admin/demos/${pending.slug}`, { method: "DELETE" })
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
