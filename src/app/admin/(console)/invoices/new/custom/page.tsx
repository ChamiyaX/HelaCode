"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { blankInvoiceDraft, InvoiceForm } from "@/admin/ui/InvoiceForm";
import type { InvoiceClientOption, InvoiceDraftInput, InvoiceProjectOption, InvoiceRecord } from "@/lib/invoices/types";

export default function NewCustomInvoicePage() {
  const router = useRouter();
  const { data, error, loading, reload } = useAdminQuery<{
    projects: InvoiceProjectOption[];
    clients: InvoiceClientOption[];
  }>("/api/admin/invoices?options=1");
  const [draft, setDraft] = useState<InvoiceDraftInput>(blankInvoiceDraft("custom"));
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");

  if (loading) return <LoadingState label="Loading clients…" />;
  if (error || !data) return <ErrorState message={error || "Could not load clients."} onRetry={() => void reload()} />;

  return (
    <div>
      <PageHeader
        title="New Custom Invoice"
        description="No project is required. Link one only when this bill should appear in a client portal."
      />
      <form
        className="max-w-3xl space-y-6 rounded-xl border border-white/8 bg-graphite p-5 sm:p-6"
        onSubmit={(event) => {
          event.preventDefault();
          setBusy(true);
          setFormError("");
          void adminJson<InvoiceRecord>("/api/admin/invoices", {
            method: "POST",
            body: JSON.stringify({ invoiceType: "custom", draft }),
          })
            .then((created) => router.push(`/admin/invoices/${created.id}`))
            .catch((err: unknown) => setFormError(err instanceof Error ? err.message : "Could not create."))
            .finally(() => setBusy(false));
        }}
      >
        <InvoiceForm value={draft} onChange={setDraft} projects={data.projects} clients={data.clients} />
        {formError ? <p className="text-sm text-red-300">{formError}</p> : null}
        <AdminButton type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save draft invoice"}
        </AdminButton>
      </form>
    </div>
  );
}
