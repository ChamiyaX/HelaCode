"use client";

import Link from "next/link";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList, AdminTextAction } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";
import type { StudioService } from "@/types/content";

export default function AdminServicesPage() {
  const { data, error, loading, reload } = useAdminQuery<StudioService[]>("/api/admin/services");
  const [pending, setPending] = useState<StudioService | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <LoadingState label="Loading services…" />;
  if (error || !data) return <ErrorState message={error || "Could not load services."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title="Services"
        description="What you offer, who it is for, and why it matters."
        action={<AdminButton href="/admin/services/new">Add service</AdminButton>}
      />
      {data.length === 0 ? (
        <EmptyState title="No services" body="Add a service offering." action={<AdminButton href="/admin/services/new">Add service</AdminButton>} />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(service) => service.slug}
          mobileTitle={(service) => service.name}
          mobileHref={(service) => `/admin/services/${service.slug}`}
          columns={[
            {
              id: "name",
              header: "Name",
              cell: (service) => (
                <Link
                  href={`/admin/services/${service.slug}`}
                  className="inline-flex min-h-11 items-center font-medium text-white hover:underline"
                >
                  {service.name}
                </Link>
              ),
            },
            {
              id: "who",
              header: "Who",
              mobileLabel: "Who",
              className: "max-w-md",
              cell: (service) => <span className="text-white/55">{service.who}</span>,
            },
          ]}
          actions={(service) => (
            <AdminTextAction danger onClick={() => setPending(service)}>
              Delete
            </AdminTextAction>
          )}
        />
      )}
      <ConfirmDialog
        open={Boolean(pending)}
        title="Delete service"
        body={`Delete “${pending?.name}”?`}
        busy={busy}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return;
          setBusy(true);
          void adminJson(`/api/admin/services/${pending.slug}`, { method: "DELETE" })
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
