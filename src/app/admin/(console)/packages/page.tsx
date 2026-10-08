"use client";

import Link from "next/link";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatMoney } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList, AdminTextAction } from "@/admin/ui/AdminResponsiveList";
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
        <AdminResponsiveList
          rows={data}
          rowKey={(pkg) => pkg.slug}
          mobileTitle={(pkg) => pkg.name}
          mobileHref={(pkg) => `/admin/packages/${pkg.slug}`}
          mobileAside={(pkg) =>
            pkg.recommended ? <span className="text-[11px] text-[#93c5fd]">Recommended</span> : null
          }
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (pkg) => (
                <>
                  <Link
                    href={`/admin/packages/${pkg.slug}`}
                    className="inline-flex min-h-11 items-center font-medium text-white hover:underline"
                  >
                    {pkg.name}
                  </Link>
                  {pkg.recommended ? <span className="ml-2 text-[11px] text-[#93c5fd]">Recommended</span> : null}
                </>
              ),
            },
            {
              id: "price",
              header: "Price",
              mobileLabel: "Price",
              cell: (pkg) => <span className="text-white/65">{formatMoney(pkg.price, pkg.currency)}</span>,
            },
            {
              id: "delivery",
              header: "Delivery",
              mobileLabel: "Delivery",
              cell: (pkg) => <span className="text-white/65">{pkg.deliveryTime}</span>,
            },
            {
              id: "revisions",
              header: "Revisions",
              mobileLabel: "Revisions",
              cell: (pkg) => <span className="text-white/65">{pkg.revisions}</span>,
            },
            {
              id: "support",
              header: "Support",
              mobileLabel: "Support",
              cell: (pkg) => <span className="text-white/65">{pkg.support}</span>,
            },
          ]}
          actions={(pkg) => (
            <AdminTextAction danger onClick={() => setPending(pkg)}>
              Delete
            </AdminTextAction>
          )}
        />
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
