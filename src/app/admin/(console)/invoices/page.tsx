"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { invoiceDeleteWarning } from "@/lib/admin/delete-warnings";
import { DeleteAction } from "@/admin/ui/DeleteAction";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { TextInput } from "@/admin/ui/fields";
import {
  displayProjectReference,
  invoiceStatusLabels,
  invoiceStatuses,
  invoiceTypeLabels,
  type InvoiceRecord,
  type InvoiceStatus,
  type InvoiceType,
} from "@/lib/invoices/types";
import { formatLkr } from "@/lib/pricing/format";
import { cn } from "@/lib/cn";

type Filter = "all" | InvoiceType | InvoiceStatus;

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "project", label: "Project" },
  { id: "custom", label: "Custom" },
  ...invoiceStatuses.map((status) => ({ id: status, label: invoiceStatusLabels[status] })),
];

export default function AdminInvoicesPage() {
  const { data, error, loading, reload } = useAdminQuery<InvoiceRecord[]>("/api/admin/invoices");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (data ?? []).filter((invoice) => {
      const matchesFilter =
        filter === "all" || invoice.invoiceType === filter || invoice.status === filter;
      if (!matchesFilter) return false;
      if (!needle) return true;
      return [invoice.number, invoice.clientName, invoice.companyName, displayProjectReference(invoice.projectReference)]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [data, filter, query]);

  if (loading) return <LoadingState label="Loading invoices…" />;
  if (error || !data) return <ErrorState message={error || "Could not load invoices."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Final bills for an existing project, or a custom service with no quotation."
        action={<AdminButton href="/admin/invoices/new">Create invoice</AdminButton>}
      />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <TextInput
          value={query}
          placeholder="Search number, client, or reference"
          onChange={(event) => setQuery(event.target.value)}
          className="sm:max-w-xs"
        />
      </div>
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[12px]",
              filter === item.id ? "border-gold bg-gold/10 text-gold" : "border-white/10 text-white/55",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="No invoices"
          body="Create a project invoice or a custom invoice."
          action={<AdminButton href="/admin/invoices/new">Create invoice</AdminButton>}
        />
      ) : (
        <AdminResponsiveList
          rows={rows}
          rowKey={(invoice) => invoice.id}
          mobileTitle={(invoice) => <span className="font-mono">{invoice.number}</span>}
          mobileHref={(invoice) => `/admin/invoices/${invoice.id}`}
          mobileAside={(invoice) => (
            <span className="text-[11px] text-gold">{invoiceStatusLabels[invoice.status]}</span>
          )}
          actions={(invoice) => (
            <>
              <a
                href={`/api/admin/invoices/${invoice.id}/pdf`}
                className="inline-flex min-h-11 items-center px-2 text-[13px] font-medium text-[#93c5fd] hover:text-white"
              >
                PDF
              </a>
              <DeleteAction
                endpoint={`/api/admin/invoices/${invoice.id}`}
                title={`Delete ${invoice.number}?`}
                body={invoiceDeleteWarning(invoice)}
                onDeleted={() => reload()}
              />
            </>
          )}
          emptyActionsLabel=""
          columns={[
            {
              id: "number",
              header: "Invoice",
              cell: (invoice) => (
                <Link href={`/admin/invoices/${invoice.id}`} className="font-mono text-white hover:underline">
                  {invoice.number}
                </Link>
              ),
            },
            {
              id: "type",
              header: "Type",
              mobileLabel: "Type",
              cell: (invoice) => <span className="text-white/70">{invoiceTypeLabels[invoice.invoiceType]}</span>,
            },
            {
              id: "client",
              header: "Client",
              mobileLabel: "Client",
              cell: (invoice) => <span className="text-white/70">{invoice.clientName || "—"}</span>,
            },
            {
              id: "reference",
              header: "Project",
              mobileLabel: "Project",
              cell: (invoice) => (
                <span className="font-mono text-[12px] text-white/45">
                  {displayProjectReference(invoice.projectReference)}
                </span>
              ),
            },
            {
              id: "total",
              header: "Total",
              mobileLabel: "Total",
              cell: (invoice) => <span className="tabular-nums text-white/80">{formatLkr(invoice.total)}</span>,
            },
            {
              id: "balance",
              header: "Balance",
              mobileLabel: "Balance",
              cell: (invoice) => <span className="tabular-nums text-white/80">{formatLkr(invoice.balanceDue)}</span>,
            },
            {
              id: "status",
              header: "Status",
              cell: (invoice) => <span className="text-[12px] text-gold">{invoiceStatusLabels[invoice.status]}</span>,
            },
            {
              id: "date",
              header: "Date",
              mobileLabel: "Date",
              cell: (invoice) => <span className="text-white/45">{formatDate(invoice.invoiceDate)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
