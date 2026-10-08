"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { formatLkr } from "@/lib/pricing/format";
import type { AdminProjectListItem, ProjectPaymentSummaryStatus } from "@/lib/projects/types";

const paymentLabels: Record<ProjectPaymentSummaryStatus, string> = {
  none: "—",
  pending: "PENDING",
  partial: "PARTIAL",
  paid: "PAID",
  refunded: "REFUNDED",
};

function paymentLabel(status: ProjectPaymentSummaryStatus) {
  return paymentLabels[status] ?? "—";
}

export default function AdminClientProjectsPage() {
  const { data, error, loading, reload } = useAdminQuery<AdminProjectListItem[]>("/api/admin/client-projects");

  if (loading) return <LoadingState label="Loading client projects…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load projects."} onRetry={() => void reload()} />;
  }

  return (
    <div>
      <PageHeader
        title="Projects"
        description="Delivery jobs from Start a Project. Portfolio case studies live under Settings → My Works."
      />
      {data.length === 0 ? (
        <EmptyState
          title="No client projects yet"
          body="Submitted briefs from /start appear here with reference numbers and delivery status."
        />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(project) => project.id}
          mobileTitle={(project) => (
            <span>
              <span className="font-mono">{project.reference}</span>
              <span className="mt-0.5 block text-[12px] font-normal text-white/45">{project.projectName}</span>
            </span>
          )}
          mobileHref={(project) => `/admin/client-projects/${project.id}`}
          mobileAside={(project) => (
            <span className="rounded-full border border-gold/25 bg-gold/10 px-2.5 py-1 text-[10px] font-medium tracking-wide text-gold">
              {project.statusLabel}
            </span>
          )}
          columns={[
            {
              id: "reference",
              header: "Reference",
              cell: (project) => (
                <div>
                  <Link
                    href={`/admin/client-projects/${project.id}`}
                    className="inline-flex min-h-11 items-center font-mono text-white hover:underline"
                  >
                    {project.reference}
                  </Link>
                  <p className="mt-0.5 text-[12px] text-white/40">{project.projectName}</p>
                </div>
              ),
            },
            {
              id: "client",
              header: "Client",
              mobileLabel: "Client",
              cell: (project) => (
                <div className="text-white/70">
                  <p>{project.clientName}</p>
                  {project.clientBusiness ? (
                    <p className="text-[12px] text-white/40">{project.clientBusiness}</p>
                  ) : null}
                </div>
              ),
            },
            {
              id: "type",
              header: "Type",
              mobileLabel: "Type",
              cell: (project) => <span className="text-white/65">{project.projectType || "—"}</span>,
            },
            {
              id: "estimate",
              header: "Estimate",
              mobileLabel: "Estimate",
              cell: (project) => (
                <span className="tabular-nums text-white/80">
                  {project.estimatedPrice != null ? formatLkr(project.estimatedPrice) : "Custom quote"}
                </span>
              ),
            },
            {
              id: "quotation",
              header: "Quotation",
              mobileLabel: "Quotation",
              cell: (project) => <span className="text-[12px] text-gold">{project.quotationStatus}</span>,
            },
            {
              id: "payment",
              header: "Payment",
              mobileLabel: "Payment",
              cell: (project) => (
                <span className="text-[12px] text-white/65">{paymentLabel(project.paymentStatus)}</span>
              ),
            },
            {
              id: "stage",
              header: "Stage",
              cell: (project) => (
                <div>
                  <p className="text-[12px] font-medium text-white/85">{project.statusLabel}</p>
                  <p className="text-[11px] text-white/40">{project.currentMilestone}</p>
                </div>
              ),
            },
            {
              id: "progress",
              header: "Progress",
              mobileLabel: "Progress",
              cell: (project) => (
                <div className="flex min-w-0 items-center gap-2">
                  <div className="h-1.5 w-16 flex-1 overflow-hidden rounded-full bg-white/10 sm:w-auto">
                    <div className="h-full rounded-full bg-maroon" style={{ width: `${project.progress}%` }} />
                  </div>
                  <span className="tabular-nums text-[12px] text-white/55">{project.progress}%</span>
                </div>
              ),
            },
            {
              id: "created",
              header: "Created",
              mobileLabel: "Created",
              cell: (project) => <span className="text-white/45">{formatDate(project.createdAt)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
