"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { invoiceNumberFromNote, paymentDeleteWarning } from "@/lib/admin/delete-warnings";
import { DeleteAction } from "@/admin/ui/DeleteAction";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { AdminButton, EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { formatLkr } from "@/lib/pricing/format";
import {
  paymentMethodLabels,
  paymentStatusLabels,
  paymentTypeLabels,
  type PaymentRecord,
} from "@/lib/payments/types";

export default function AdminPaymentsPage() {
  const { data, error, loading, reload } = useAdminQuery<PaymentRecord[]>("/api/admin/payments");

  if (loading) return <LoadingState label="Loading payments…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load payments."} onRetry={() => void reload()} />;
  }

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Manual payment tracking. Online gateways are not connected — record bank transfers, cash, and card payments here."
        action={<AdminButton href="/admin/payments/new">Record payment</AdminButton>}
      />
      {data.length === 0 ? (
        <EmptyState
          title="No payments recorded"
          body="Record an advance, milestone, or final payment against a client project."
          action={<AdminButton href="/admin/payments/new">Record payment</AdminButton>}
        />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(payment) => payment.id}
          mobileTitle={(payment) => <span className="font-mono">{payment.reference}</span>}
          mobileHref={(payment) => `/admin/payments/${payment.id}`}
          emptyActionsLabel=""
          actions={(payment) => (
            <DeleteAction
              endpoint={`/api/admin/payments/${payment.id}`}
              title={`Delete payment ${payment.reference}?`}
              body={paymentDeleteWarning(payment)}
              onDeleted={() => reload()}
            />
          )}
          mobileAside={(payment) => (
            <span className="text-[11px] font-medium text-gold">{paymentStatusLabels[payment.status]}</span>
          )}
          columns={[
            {
              id: "reference",
              header: "Payment ref",
              cell: (payment) => (
                <Link
                  href={`/admin/payments/${payment.id}`}
                  className="inline-flex min-h-11 items-center font-mono text-white hover:underline"
                >
                  {payment.reference}
                </Link>
              ),
            },
            {
              id: "invoice",
              header: "Invoice",
              mobileLabel: "Invoice",
              cell: (payment) => (
                <span className="font-mono text-[12px] text-white/65">{invoiceNumberFromNote(payment.note) || "—"}</span>
              ),
            },
            {
              id: "project",
              header: "Project",
              mobileLabel: "Project",
              cell: (payment) => (
                <div className="text-white/65">
                  <p>{payment.projectName || "—"}</p>
                  <p className="font-mono text-[11px] text-white/35">{payment.projectReference}</p>
                </div>
              ),
            },
            {
              id: "amount",
              header: "Amount",
              mobileLabel: "Amount",
              cell: (payment) => (
                <span className="tabular-nums text-white/80">{formatLkr(payment.amount)}</span>
              ),
            },
            {
              id: "type",
              header: "Type",
              mobileLabel: "Type",
              cell: (payment) => (
                <span className="text-white/65">{paymentTypeLabels[payment.paymentType]}</span>
              ),
            },
            {
              id: "method",
              header: "Method",
              mobileLabel: "Method",
              cell: (payment) => (
                <span className="text-white/65">{paymentMethodLabels[payment.paymentMethod]}</span>
              ),
            },
            {
              id: "date",
              header: "Date",
              mobileLabel: "Date",
              cell: (payment) => (
                <span className="text-white/45">
                  {payment.paymentDate || (payment.paidAt ? formatDate(payment.paidAt) : "—")}
                </span>
              ),
            },
            {
              id: "status",
              header: "Status",
              cell: (payment) => (
                <span className="text-[12px] text-gold">{paymentStatusLabels[payment.status]}</span>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
