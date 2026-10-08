"use client";

import { useParams, useRouter } from "next/navigation";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { QuotationForm, quotationToForm } from "@/admin/ui/QuotationForm";
import type { QuotationRecord } from "@/lib/quotations/types";

export default function EditQuotationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, loading, reload } = useAdminQuery<QuotationRecord>(
    params.id ? `/api/admin/quotations/${params.id}` : null,
  );

  if (loading) return <LoadingState label="Loading quotation…" />;
  if (error || !data) return <ErrorState message={error || "Quotation not found."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title={data.number}
        description={`${data.projectReference ?? ""} · ${data.clientName ?? ""} · Version ${data.version}`}
        action={
          <a
            href={`/api/admin/quotations/${params.id}/pdf`}
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/12 px-4 py-2.5 text-[13px] font-medium text-white/80 transition hover:bg-white/5"
          >
            Download PDF
          </a>
        }
      />
      {data.changeRequestMessage ? (
        <div className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
          <p className="font-medium">Client change request</p>
          <p className="mt-2 whitespace-pre-wrap text-amber-100/90">{data.changeRequestMessage}</p>
        </div>
      ) : null}
      <div className="max-w-4xl rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
        <QuotationForm
          initial={quotationToForm(data)}
          submitLabel="Save quotation"
          onSubmit={async (form) => {
            await adminJson(`/api/admin/quotations/${params.id}`, {
              method: "PUT",
              body: JSON.stringify({
                content: form.content,
                items: form.items,
                status: form.status,
              }),
            });
            router.push("/admin/quotations");
          }}
          onSend={async (form) => {
            await adminJson(`/api/admin/quotations/${params.id}`, {
              method: "PUT",
              body: JSON.stringify({
                content: form.content,
                items: form.items,
                status: "sent",
              }),
            });
            router.push("/admin/quotations");
          }}
        />
      </div>
    </div>
  );
}
