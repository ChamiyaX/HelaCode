"use client";

import Link from "next/link";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatMoney } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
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
        title="Demo websites"
        description="Premade sites, previews, pricing, and featured status."
        action={<AdminButton href="/admin/demos/new">Add demo</AdminButton>}
      />
      {data.length === 0 ? (
        <EmptyState title="No demos" body="Add a premade website to the showroom." action={<AdminButton href="/admin/demos/new">Add demo</AdminButton>} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/8">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-elevated text-[12px] uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Featured</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 bg-graphite">
              {data.map((demo) => (
                <tr key={demo.slug}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/demos/${demo.slug}`} className="font-medium text-white hover:underline">
                      {demo.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-white/65">{demo.category}</td>
                  <td className="px-4 py-3 text-white/65">{formatMoney(demo.startingPrice, demo.currency)}</td>
                  <td className="px-4 py-3 text-white/65">{demo.featured ? "Yes" : "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" className="text-[13px] text-red-300" onClick={() => setPending(demo)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
