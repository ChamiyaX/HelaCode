"use client";

import Link from "next/link";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatMoney } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";
import type { WebsitePackage } from "@/types/content";

export default function AdminPackagesPage() {
  const { data, error, loading, reload } = useAdminQuery<WebsitePackage[]>("/api/admin/packages");
  const [pending, setPending] = useState<WebsitePackage | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingState label="Loading packages…" />;
  if (error || !data) return <ErrorState message={error || "Could not load packages."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title="Packages"
        description="Pricing, features, delivery, revisions, and support."
        action={<AdminButton href="/admin/packages/new">Add package</AdminButton>}
      />
      {data.length === 0 ? (
        <EmptyState title="No packages" body="Add a pricing package." action={<AdminButton href="/admin/packages/new">Add package</AdminButton>} />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/8">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-elevated text-[12px] uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Price</th>
                <th className="px-4 py-3 font-medium">Delivery</th>
                <th className="px-4 py-3 font-medium">Revisions</th>
                <th className="px-4 py-3 font-medium">Support</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 bg-graphite">
              {data.map((pkg) => (
                <tr key={pkg.slug}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/packages/${pkg.slug}`} className="font-medium text-white hover:underline">
                      {pkg.name}
                    </Link>
                    {pkg.recommended ? <span className="ml-2 text-[11px] text-[#93c5fd]">Recommended</span> : null}
                  </td>
                  <td className="px-4 py-3 text-white/65">{formatMoney(pkg.price, pkg.currency)}</td>
                  <td className="px-4 py-3 text-white/65">{pkg.deliveryTime}</td>
                  <td className="px-4 py-3 text-white/65">{pkg.revisions}</td>
                  <td className="px-4 py-3 text-white/65">{pkg.support}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" className="text-[13px] text-red-300" onClick={() => setPending(pkg)}>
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
        title="Delete package"
        body={`Delete “${pending?.name}”?`}
        busy={busy}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          setBusy(true);
          void adminJson(`/api/admin/packages/${pending.slug}`, { method: "DELETE" })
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
