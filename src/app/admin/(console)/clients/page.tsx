"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import type { AdminClientListItem } from "@/lib/clients/types";

export default function AdminClientsPage() {
  const { data, error, loading, reload } = useAdminQuery<AdminClientListItem[]>("/api/admin/clients");

  if (loading) return <LoadingState label="Loading clients…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load clients."} onRetry={() => void reload()} />;
  }

  return (
    <div>
      <PageHeader
        title="Clients"
        description="People and businesses linked to delivery projects from Start a Project."
      />
      {data.length === 0 ? (
        <EmptyState
          title="No clients yet"
          body="Clients are created when a brief is saved or submitted from /start."
        />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(client) => client.id}
          mobileTitle={(client) => (
            <>
              <span className="block">{client.name}</span>
              {client.business ? (
                <span className="mt-0.5 block text-[12px] font-normal text-white/40">{client.business}</span>
              ) : null}
            </>
          )}
          columns={[
            {
              id: "client",
              header: "Client",
              cell: (client) => (
                <>
                  <p className="font-medium text-white">{client.name}</p>
                  {client.business ? (
                    <p className="mt-0.5 text-[12px] text-white/40">{client.business}</p>
                  ) : null}
                </>
              ),
            },
            {
              id: "contact",
              header: "Contact",
              mobileLabel: "Contact",
              cell: (client) => (
                <div className="text-white/65">
                  <p>{client.email || "—"}</p>
                  <p className="text-[12px] text-white/40">{client.phone || "—"}</p>
                </div>
              ),
            },
            {
              id: "projects",
              header: "Projects",
              mobileLabel: "Projects",
              cell: (client) => <span className="tabular-nums text-white/80">{client.projectCount}</span>,
            },
            {
              id: "latest",
              header: "Latest project",
              mobileLabel: "Latest project",
              cell: (client) =>
                client.latestProjectId ? (
                  <>
                    <Link
                      href={`/admin/client-projects/${client.latestProjectId}`}
                      className="inline-flex min-h-11 items-center font-mono text-white hover:underline"
                    >
                      {client.latestProjectReference}
                    </Link>
                    <p className="text-[12px] text-white/40">{client.latestProjectName}</p>
                  </>
                ) : (
                  <span className="text-white/40">—</span>
                ),
            },
            {
              id: "since",
              header: "Since",
              mobileLabel: "Since",
              cell: (client) => <span className="text-white/45">{formatDate(client.createdAt)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
