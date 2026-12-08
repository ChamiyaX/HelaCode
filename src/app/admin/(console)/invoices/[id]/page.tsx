"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { DeleteAction } from "@/admin/ui/DeleteAction";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import { Field, Select, TextArea, TextInput } from "@/admin/ui/fields";
import { InvoiceForm } from "@/admin/ui/InvoiceForm";
import {
  invoicePaymentMethodLabels,
  invoicePaymentMethods,
  invoiceStatusLabels,
  invoiceTypeLabels,
  type InvoiceDraftInput,
  type InvoicePaymentMethod,
  type InvoiceRecord,
} from "@/lib/invoices/types";
import { invoiceDeleteWarning } from "@/lib/admin/delete-warnings";
import { computeInvoiceTotals } from "@/lib/invoices/totals";
import { formatLkr } from "@/lib/pricing/format";

function toDraft(invoice: InvoiceRecord): InvoiceDraftInput {
  return {
    invoiceType: invoice.invoiceType,
    projectId: invoice.projectId,
    clientId: invoice.clientId,
    clientName: invoice.clientName,
    companyName: invoice.companyName,
    phone: invoice.phone,
    email: invoice.email,
    billingAddress: invoice.billingAddress,
    projectReference: invoice.projectReference === "N/A" ? "" : invoice.projectReference,
    projectDetails: invoice.projectDetails,
    invoiceDate: invoice.invoiceDate,
    dueDate: invoice.dueDate,
    notes: invoice.notes,
    paymentTerms: invoice.paymentTerms,
    discountAmount: invoice.discountAmount,
    taxEnabled: invoice.taxEnabled,
    taxRate: invoice.taxRate,
    items: invoice.items.map((item) => ({
      label: item.label,
      quantity: item.quantity,
      unitAmount: item.unitAmount,
    })),
  };
}

export default function AdminInvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, loading, reload, setData } = useAdminQuery<InvoiceRecord>(`/api/admin/invoices/${params.id}`);
  const [draft, setDraft] = useState<InvoiceDraftInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [payment, setPayment] = useState({
    amount: "",
    paymentDate: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }),
    paymentMethod: "bank_transfer" as InvoicePaymentMethod,
    paymentReference: "",
    notes: "",
  });

  if (loading) return <LoadingState label="Loading invoice…" />;
  if (error || !data) return <ErrorState message={error || "Invoice not found."} onRetry={() => void reload()} />;

  const invoice = data;
  const form = draft ?? toDraft(invoice);
  const editable = invoice.status === "draft";

  const formTotal = computeInvoiceTotals({
    items: form.items,
    discountAmount: Number(form.discountAmount) || 0,
    taxEnabled: form.taxEnabled,
    taxRate: Number(form.taxRate) || 0,
    amountPaid: 0,
  }).total;
  const canTakePayment = invoice.status !== "paid" && invoice.status !== "cancelled" && invoice.balanceDue > 0;

  async function run(action: "save" | "issue" | "cancel" | "pay") {
    if (action === "issue") {
      const ok = window.confirm(
        `Issue ${invoice.number} for ${formatLkr(formTotal)}?\n\nOnce issued, the invoice can no longer be edited and it becomes visible to the client in their portal.`,
      );
      if (!ok) return;
    }
    if (action === "cancel") {
      const ok = window.confirm(
        `Cancel ${invoice.number}?\n\nThe client will see it as cancelled. Any payments on it stay on the project and are applied to the project's next invoice.`,
      );
      if (!ok) return;
    }
    if (action === "pay") {
      const amount = Number(payment.amount);
      if (!Number.isFinite(amount) || amount <= 0) {
        setFormError("Enter a payment amount greater than zero.");
        return;
      }
      if (amount > invoice.balanceDue + 0.005) {
        setFormError(`The payment cannot be more than the balance due (${formatLkr(invoice.balanceDue)}).`);
        return;
      }
    }
    setBusy(true);
    setFormError("");
    try {
      if (action === "issue") {
        await adminJson<InvoiceRecord>(`/api/admin/invoices/${invoice.id}`, {
          method: "PATCH",
          body: JSON.stringify({ action: "save", draft: form }),
        });
      }
      const updated =
        action === "pay"
          ? await adminJson<InvoiceRecord>(`/api/admin/invoices/${invoice.id}/payments`, {
              method: "POST",
              body: JSON.stringify({ ...payment, amount: Number(payment.amount) }),
            })
          : await adminJson<InvoiceRecord>(`/api/admin/invoices/${invoice.id}`, {
              method: "PATCH",
              body: JSON.stringify(action === "save" ? { action, draft: form } : { action }),
            });
      setData(updated);
      setDraft(null);
      if (action === "pay") setPayment((current) => ({ ...current, amount: "", paymentReference: "", notes: "" }));
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Could not update the invoice.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={invoice.number}
        description={`${invoiceTypeLabels[invoice.invoiceType]} invoice · ${invoiceStatusLabels[invoice.status]}`}
        action={
          <>
            <a
              href={`/api/admin/invoices/${invoice.id}/pdf?view=1`}
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/12 px-4 text-[13px] font-medium text-white/80 hover:bg-white/5"
            >
              View PDF
            </a>
            <a
              href={`/api/admin/invoices/${invoice.id}/pdf`}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-white/12 px-4 text-[13px] font-medium text-white/80 hover:bg-white/5"
            >
              Download PDF
            </a>
            <DeleteAction
              endpoint={`/api/admin/invoices/${invoice.id}`}
              title={`Delete ${invoice.number}?`}
              body={invoiceDeleteWarning(invoice)}
              label="Delete invoice"
              onDeleted={() => router.push("/admin/invoices")}
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-red-400/30 px-4 text-[13px] font-medium text-red-300 hover:bg-red-500/10"
            />
          </>
        }
      />
      <div className="mb-6 grid gap-3 rounded-xl border border-white/8 bg-graphite p-4 text-sm sm:grid-cols-4">
        <p className="text-white/50">Total <span className="mt-1 block text-white">{formatLkr(invoice.total)}</span></p>
        <p className="text-white/50">Paid <span className="mt-1 block text-white">{formatLkr(invoice.amountPaid)}</span></p>
        <p className="text-white/50">Balance <span className="mt-1 block text-gold">{formatLkr(invoice.balanceDue)}</span></p>
        <p className="text-white/50">
          Project{" "}
          <span className="mt-1 block font-mono text-white">{invoice.projectReference}</span>
        </p>
      </div>

      {editable && invoice.total <= 0 ? (
        <p className="mb-4 max-w-3xl rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[13px] text-amber-100">
          This draft totals Rs. 0
          {invoice.invoiceType === "project" ? ", usually because the project has no accepted quotation" : ""}. Set the
          item amount below and save before issuing — invoices with no amount cannot be issued.
        </p>
      ) : null}

      {editable ? (
        <div className="max-w-3xl space-y-5 rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
          <InvoiceForm
            value={form}
            onChange={setDraft}
            lockProject={invoice.invoiceType === "project"}
          />
          {formError ? <p className="text-sm text-red-300">{formError}</p> : null}
          <div className="flex flex-wrap gap-2">
            <AdminButton type="button" disabled={busy} onClick={() => void run("save")}>
              {busy ? "Saving…" : "Save draft"}
            </AdminButton>
            <AdminButton type="button" variant="ghost" disabled={busy || formTotal <= 0} onClick={() => void run("issue")}>
              Issue invoice
            </AdminButton>
          </div>
          <p className="text-[12px] text-white/40">
            Issuing saves your changes, locks the invoice and shows it in the client portal. Use View PDF to check it first.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="space-y-4 rounded-xl border border-white/8 bg-graphite p-5">
            <h2 className="text-sm font-medium text-white">Bill to</h2>
            <p className="text-sm leading-relaxed text-white/70">
              {invoice.clientName}
              {invoice.companyName ? ` · ${invoice.companyName}` : ""}
              <br />
              {[invoice.phone, invoice.email, invoice.billingAddress].filter(Boolean).join(" · ") || "—"}
            </p>
            <ul className="divide-y divide-white/8 text-sm">
              {invoice.items.map((item, index) => (
                <li key={index} className="flex justify-between gap-3 py-2 text-white/75">
                  <span>
                    {item.label}{" "}
                    <span className="text-white/40">
                      {item.quantity} × {formatLkr(item.unitAmount)}
                    </span>
                  </span>
                  <span className="tabular-nums">{formatLkr(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            {invoice.notes ? <p className="text-sm text-white/50">{invoice.notes}</p> : null}
            {invoice.paymentTerms ? <p className="text-sm text-white/50">{invoice.paymentTerms}</p> : null}
          </section>
          <section className="space-y-4">
            <div className="rounded-xl border border-white/8 bg-graphite p-5">
              <h2 className="text-sm font-medium text-white">Record payment</h2>
              {!canTakePayment ? (
                <p className="mt-2 text-sm text-white/50">
                  {invoice.status === "cancelled" ? "Cancelled invoices cannot take payments." : "This invoice is paid."}
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  <Field label="Amount" hint={`Balance due: ${formatLkr(invoice.balanceDue)}`}>
                    <div className="flex gap-2">
                      <TextInput
                        type="number"
                        min={0}
                        max={invoice.balanceDue}
                        step="0.01"
                        value={payment.amount}
                        onChange={(event) => setPayment({ ...payment, amount: event.target.value })}
                      />
                      <button
                        type="button"
                        className="shrink-0 rounded-lg border border-white/12 px-3 text-[12px] text-white/75 hover:bg-white/5"
                        onClick={() => setPayment({ ...payment, amount: String(invoice.balanceDue) })}
                      >
                        Full balance
                      </button>
                    </div>
                  </Field>
                  <Field label="Payment date">
                    <TextInput
                      type="date"
                      value={payment.paymentDate}
                      onChange={(event) => setPayment({ ...payment, paymentDate: event.target.value })}
                    />
                  </Field>
                  <Field label="Method">
                    <Select
                      value={payment.paymentMethod}
                      onChange={(event) =>
                        setPayment({ ...payment, paymentMethod: event.target.value as InvoicePaymentMethod })
                      }
                    >
                      {invoicePaymentMethods.map((method) => (
                        <option key={method} value={method}>
                          {invoicePaymentMethodLabels[method]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Payment reference">
                    <TextInput
                      value={payment.paymentReference}
                      onChange={(event) => setPayment({ ...payment, paymentReference: event.target.value })}
                    />
                  </Field>
                  <Field label="Notes">
                    <TextArea value={payment.notes} onChange={(event) => setPayment({ ...payment, notes: event.target.value })} />
                  </Field>
                  <AdminButton type="button" disabled={busy || !payment.amount} onClick={() => void run("pay")}>
                    {busy ? "Saving…" : "Save payment"}
                  </AdminButton>
                </div>
              )}
            </div>
            <div className="rounded-xl border border-white/8 bg-graphite p-5">
              <h2 className="text-sm font-medium text-white">Payments</h2>
              {invoice.payments.length === 0 ? (
                <p className="mt-2 text-sm text-white/45">No payments recorded.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm text-white/70">
                  {invoice.payments.map((item) => (
                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {formatDate(item.paymentDate)} · {formatLkr(item.amount)} · {invoicePaymentMethodLabels[item.paymentMethod]}
                        {item.paymentReference ? ` · ${item.paymentReference}` : ""}
                      </span>
                      <DeleteAction
                        endpoint={`/api/admin/invoices/${invoice.id}/payments?paymentId=${item.id}`}
                        title="Delete this payment?"
                        body="This removes the payment from the invoice and recalculates its status. If it was recorded from this invoice it is also removed from the project payments; a payment entered on the Payments page is kept. The project status does not roll back."
                        onDeleted={() => reload()}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {invoice.status !== "paid" && invoice.status !== "cancelled" ? (
              <AdminButton type="button" variant="danger" disabled={busy} onClick={() => void run("cancel")}>
                Cancel invoice
              </AdminButton>
            ) : null}
          </section>
        </div>
      )}

      {formError && !editable ? <p className="mt-4 text-sm text-red-300">{formError}</p> : null}

      {invoice.events.length ? (
        <section className="mt-8">
          <h2 className="text-sm font-medium text-white">History</h2>
          <ul className="mt-3 space-y-2 text-sm text-white/55">
            {invoice.events.map((event) => (
              <li key={event.id}>
                {formatDate(event.createdAt)} · {event.summary}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
