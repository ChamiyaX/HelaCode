"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { DeleteAction } from "@/admin/ui/DeleteAction";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { PaymentForm } from "@/admin/ui/PaymentForm";
import { paymentDeleteWarning } from "@/lib/admin/delete-warnings";
import { formatLkr } from "@/lib/pricing/format";
import {
  paymentMethodLabels,
  paymentStatusLabels,
  paymentTypeLabels,
  type PaymentProjectOption,
  type PaymentRecord,
} from "@/lib/payments/types";

export default function AdminPaymentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const payment = useAdminQuery<PaymentRecord>(params.id ? `/api/admin/payments/${params.id}` : null);
  const projects = useAdminQuery<PaymentProjectOption[]>("/api/admin/payments?projects=1");

  if (payment.loading || projects.loading) return <LoadingState label="Loading payment…" />;
  if (payment.error || !payment.data) {
    return <ErrorState message={payment.error || "Payment not found."} onRetry={() => void payment.reload()} />;
  }
  if (projects.error || !projects.data) {
    return <ErrorState message={projects.error || "Could not load projects."} onRetry={() => void projects.reload()} />;
  }

  const row = payment.data;

  return (
    <div>
      <PageHeader
        title={row.reference}
        description={`${paymentTypeLabels[row.paymentType]} · ${formatLkr(row.amount)} · ${paymentStatusLabels[row.status]}`}
        action={
          <>
            <Link href="/admin/payments" className="inline-flex min-h-11 items-center text-[13px] text-[#93c5fd]">
              Back to list
            </Link>
            <DeleteAction
              endpoint={`/api/admin/payments/${row.id}`}
              title={`Delete payment ${row.reference}?`}
              body={paymentDeleteWarning(row)}
              label="Delete payment"
              onDeleted={() => router.push("/admin/payments")}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-red-400/30 px-4 text-[13px] font-medium text-red-300 hover:bg-red-500/10"
            />
          </>
        }
      />

      <div className="mb-6 grid gap-3 rounded-xl border border-white/8 bg-elevated p-5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-[11px] uppercase tracking-wide text-white/35">Project</p>
          <p className="mt-1 text-sm text-white/85">{row.projectName}</p>
          <p className="font-mono text-[11px] text-white/40">{row.projectReference}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-white/35">Method</p>
          <p className="mt-1 text-sm text-white/85">{paymentMethodLabels[row.paymentMethod]}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-white/35">Payment date</p>
          <p className="mt-1 text-sm text-white/85">{row.paymentDate || "—"}</p>
        </div>
        <div>
          <p className="text-[11px] uppercase tracking-wide text-white/35">Recorded</p>
          <p className="mt-1 text-sm text-white/85">{formatDate(row.createdAt)}</p>
        </div>
      </div>

      <PaymentForm
        paymentId={row.id}
        projects={projects.data}
        lockedProjectId={row.projectId}
        initial={{
          projectId: row.projectId,
          amount: String(row.amount),
          paymentType: row.paymentType,
          paymentMethod: row.paymentMethod,
          paymentDate: row.paymentDate || "",
          status: row.status,
          note: row.note,
        }}
      />
    </div>
  );
}
