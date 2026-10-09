"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { DeleteAction } from "@/admin/ui/DeleteAction";
import { ConfirmDialog } from "@/admin/ui/ConfirmDialog";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { QuotationForm, quotationToForm } from "@/admin/ui/QuotationForm";
import { formatDate } from "@/admin/lib/format";
import type { QuotationRecord } from "@/lib/quotations/types";

export default function EditQuotationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, loading, reload } = useAdminQuery<QuotationRecord>(
    params.id ? `/api/admin/quotations/${params.id}` : null,
  );

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState("");

  if (loading) return <LoadingState label="Loading quotation…" />;
  if (error || !data) return <ErrorState message={error || "Quotation not found."} onRetry={() => void reload()} />;

  const canAccept = ["sent", "viewed", "change_requested"].includes(data.status);

  async function accept() {
    setAccepting(true);
    setAcceptError("");
    try {
      await adminJson(`/api/admin/quotations/${params.id}`, {
        method: "PUT",
        body: JSON.stringify({ action: "accept" }),
      });
      setConfirmOpen(false);
      await reload();
    } catch (err) {
      setConfirmOpen(false);
      setAcceptError(err instanceof Error ? err.message : "Could not accept the quotation.");
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={data.number}
        description={`${data.projectReference ?? ""} · ${data.clientName ?? ""} · Version ${data.version}`}
        action={
          <>
            {canAccept ? (
              <AdminButton type="button" onClick={() => setConfirmOpen(true)} disabled={accepting}>
                Mark as accepted
              </AdminButton>
            ) : null}
            <a
              href={`/api/admin/quotations/${params.id}/pdf`}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/12 px-4 py-2.5 text-[13px] font-medium text-white/80 transition hover:bg-white/5"
            >
              Download PDF
            </a>
            <DeleteAction
              endpoint={`/api/admin/quotations/${params.id}`}
              title={`Delete ${data.number}?`}
              body={
                data.status === "accepted"
                  ? "This quotation is accepted. Deleting it permanently removes it and its pricing, and new invoices can no longer be prefilled from it. The project status does not change."
                  : "This permanently deletes the quotation and its pricing. This cannot be undone."
              }
              label="Delete quotation"
              onDeleted={() => router.push("/admin/quotations")}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-red-400/30 px-4 text-[13px] font-medium text-red-300 hover:bg-red-500/10"
            />
          </>
        }
      />
      {data.status === "accepted" ? (
        <p className="mb-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
          Accepted{data.acceptedAt ? ` on ${formatDate(data.acceptedAt)}` : ""}. The project is now waiting on the advance
          payment, and this quotation can no longer be edited.
        </p>
      ) : null}
      {acceptError ? <p className="mb-6 text-sm text-red-300">{acceptError}</p> : null}
      <ConfirmDialog
        open={confirmOpen}
        title="Mark quotation as accepted?"
        body="Use this once the client has agreed to the quotation. The project moves to advance payment pending, other open quotations expire, and this quotation can no longer be edited."
        confirmLabel="Mark accepted"
        busy={accepting}
        onConfirm={() => void accept()}
        onClose={() => setConfirmOpen(false)}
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
