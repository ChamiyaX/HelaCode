"use client";

import Link from "next/link";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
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
        <div className="overflow-x-auto rounded-xl border border-white/8">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-elevated text-[12px] uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Who</th>
                <th className="px-4 py-3 font-medium" />
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6 bg-graphite">
              {data.map((service) => (
                <tr key={service.slug}>
                  <td className="px-4 py-3">
                    <Link href={`/admin/services/${service.slug}`} className="font-medium text-white hover:underline">
                      {service.name}
                    </Link>
                  </td>
                  <td className="max-w-md truncate px-4 py-3 text-white/55">{service.who}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" className="text-[13px] text-red-300" onClick={() => setPending(service)}>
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
