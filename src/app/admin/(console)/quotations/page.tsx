"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { DeleteAction } from "@/admin/ui/DeleteAction";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { formatLkr } from "@/lib/pricing/format";
import { quotationStatusLabels, type QuotationRecord } from "@/lib/quotations/types";

export default function AdminQuotationsPage() {
  const { data, error, loading, reload } = useAdminQuery<QuotationRecord[]>("/api/admin/quotations");

  if (loading) return <LoadingState label="Loading quotations…" />;
  if (error || !data) return <ErrorState message={error || "Could not load quotations."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="Create and send official quotations. Clients review them in the portal and request changes; you mark a quotation accepted once they confirm."
        action={<AdminButton href="/admin/quotations/new">New quotation</AdminButton>}
      />
      {data.length === 0 ? (
        <EmptyState
          title="No quotations yet"
          body="Create a quotation from a submitted client project."
          action={<AdminButton href="/admin/quotations/new">New quotation</AdminButton>}
        />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(quote) => quote.id}
          mobileTitle={(quote) => <span className="font-mono">{quote.number}</span>}
          mobileHref={(quote) => `/admin/quotations/${quote.id}`}
          mobileAside={(quote) => (
            <span className="text-[11px] font-medium text-gold">{quotationStatusLabels[quote.status]}</span>
          )}
          actions={(quote) => (
            <>
              <a
                href={`/api/admin/quotations/${quote.id}/pdf`}
                className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-[#93c5fd] hover:text-white"
              >
                PDF
              </a>
              <DeleteAction
                endpoint={`/api/admin/quotations/${quote.id}`}
                title={`Delete ${quote.number}?`}
                body={
                  quote.status === "accepted"
                    ? "This quotation is accepted. Deleting it permanently removes it and its pricing, and new invoices can no longer be prefilled from it. The project status does not change."
                    : "This permanently deletes the quotation and its pricing. This cannot be undone."
                }
                onDeleted={() => reload()}
              />
            </>
          )}
          emptyActionsLabel=""
          columns={[
            {
              id: "number",
              header: "Number",
              cell: (quote) => (
                <Link
                  href={`/admin/quotations/${quote.id}`}
                  className="inline-flex min-h-11 items-center font-mono text-white hover:underline"
                >
                  {quote.number}
                </Link>
              ),
            },
            {
              id: "project",
              header: "Project",
              mobileLabel: "Project",
              cell: (quote) => (
                <div className="text-white/65">
                  <p>{quote.projectName}</p>
                  <p className="font-mono text-[11px] text-white/35">{quote.projectReference}</p>
                </div>
              ),
            },
            {
              id: "client",
              header: "Client",
              mobileLabel: "Client",
              cell: (quote) => <span className="text-white/65">{quote.clientName}</span>,
            },
            {
              id: "total",
              header: "Total",
              mobileLabel: "Total",
              cell: (quote) => <span className="tabular-nums text-white/80">{formatLkr(quote.total)}</span>,
            },
            {
              id: "status",
              header: "Status",
              cell: (quote) => (
                <span className="text-[12px] text-gold">{quotationStatusLabels[quote.status]}</span>
              ),
            },
            {
              id: "updated",
              header: "Updated",
              mobileLabel: "Updated",
              cell: (quote) => <span className="text-white/45">{formatDate(quote.updatedAt)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
