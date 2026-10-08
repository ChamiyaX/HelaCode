"use client";

import { useMemo, useState } from "react";
import { Field, TextArea, TextInput, Select } from "@/admin/ui/fields";
import { AdminButton } from "@/admin/ui/chrome";
import { formatLkr } from "@/lib/pricing/format";
import {
  computeQuotationTotals,
  quotationStatusLabels,
  quotationStatuses,
  type QuotationContent,
  type QuotationItemInput,
  type QuotationRecord,
  type QuotationStatus,
} from "@/lib/quotations/types";

export type QuotationFormState = {
  content: QuotationContent;
  items: QuotationItemInput[];
  status: QuotationStatus;
};

export function quotationToForm(quote: QuotationRecord): QuotationFormState {
  return {
    content: {
      overview: quote.overview,
      scopeOfWork: quote.scopeOfWork,
      pagesText: quote.pagesText,
      featuresText: quote.featuresText,
      discountAmount: quote.discountAmount,
      discountLabel: quote.discountLabel,
      advancePercent: quote.advancePercent,
      balancePercent: quote.balancePercent,
      timeline: quote.timeline,
      revisionPolicy: quote.revisionPolicy,
      clientResponsibilities: quote.clientResponsibilities,
      exclusions: quote.exclusions,
      terms: quote.terms,
      paymentTerms: quote.paymentTerms,
      clientNote: quote.clientNote,
      internalNote: quote.internalNote,
      validUntil: quote.validUntil,
      issuedOn: quote.issuedOn,
    },
    items: quote.items.length ? quote.items : [{ label: "Website design & development", quantity: 1, unitAmount: 0 }],
    status: quote.status,
  };
}

export function QuotationForm({
  initial,
  submitLabel,
  onSubmit,
  onSend,
}: {
  initial: QuotationFormState;
  submitLabel: string;
  onSubmit: (value: QuotationFormState) => Promise<void>;
  onSend?: (value: QuotationFormState) => Promise<void>;
}) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const totals = useMemo(
    () => computeQuotationTotals(form.items, form.content.discountAmount, form.content.advancePercent),
    [form.items, form.content.discountAmount, form.content.advancePercent],
  );

  function normalized(): QuotationFormState {
    return {
      ...form,
      content: {
        ...form.content,
        balancePercent: 100 - Number(form.content.advancePercent || 0),
        discountAmount: Number(form.content.discountAmount || 0),
        advancePercent: Number(form.content.advancePercent || 0),
      },
      items: form.items.map((item, index) => ({
        ...item,
        quantity: Number(item.quantity) || 1,
        unitAmount: Number(item.unitAmount) || 0,
        sortOrder: index,
      })),
    };
  }

  function patchContent(partial: Partial<QuotationContent>) {
    setForm((current) => ({ ...current, content: { ...current.content, ...partial } }));
  }

  function patchItem(index: number, partial: Partial<QuotationItemInput>) {
    setForm((current) => ({
      ...current,
      items: current.items.map((item, i) => (i === index ? { ...item, ...partial } : item)),
    }));
  }

  return (
    <form
      className="space-y-8"
      onSubmit={(event) => {
        event.preventDefault();
        setBusy(true);
        setError("");
        void onSubmit(normalized())
          .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not save."))
          .finally(() => setBusy(false));
      }}
    >
      <section className="grid gap-4 sm:grid-cols-3">
        <Field label="Issued on">
          <TextInput
            type="date"
            value={form.content.issuedOn?.slice(0, 10) || ""}
            onChange={(event) => patchContent({ issuedOn: event.target.value })}
          />
        </Field>
        <Field label="Valid until">
          <TextInput
            type="date"
            value={form.content.validUntil?.slice(0, 10) || ""}
            onChange={(event) => patchContent({ validUntil: event.target.value || null })}
          />
        </Field>
        <Field label="Status">
          <Select
            value={form.status}
            onChange={(event) => setForm((current) => ({ ...current, status: event.target.value as QuotationStatus }))}
          >
            {quotationStatuses
              .filter((status) => {
                if (status === form.status) return true;
                if (status === "accepted") return ["sent", "viewed", "change_requested"].includes(form.status);
                if (form.status === "accepted") return false;
                return status !== "viewed";
              })
              .map((status) => (
                <option key={status} value={status}>
                  {quotationStatusLabels[status]}
                </option>
              ))}
          </Select>
        </Field>
      </section>

      <section className="space-y-4">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/40">Project content</h2>
        <Field label="Project overview">
          <TextArea value={form.content.overview} onChange={(event) => patchContent({ overview: event.target.value })} />
        </Field>
        <Field label="Scope of work">
          <TextArea
            value={form.content.scopeOfWork}
            onChange={(event) => patchContent({ scopeOfWork: event.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Pages">
            <TextArea value={form.content.pagesText} onChange={(event) => patchContent({ pagesText: event.target.value })} />
          </Field>
          <Field label="Features">
            <TextArea
              value={form.content.featuresText}
              onChange={(event) => patchContent({ featuresText: event.target.value })}
            />
          </Field>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/40">Pricing items</h2>
          <button
            type="button"
            className="text-[13px] text-gold"
            onClick={() =>
              setForm((current) => ({
                ...current,
                items: [...current.items, { label: "", quantity: 1, unitAmount: 0 }],
              }))
            }
          >
            Add line
          </button>
        </div>
        <div className="space-y-3">
          {form.items.map((item, index) => (
            <div key={index} className="grid gap-2 rounded-lg border border-white/8 p-3 sm:grid-cols-[1.4fr_0.4fr_0.6fr_auto]">
              <TextInput
                placeholder="Label"
                value={item.label}
                onChange={(event) => patchItem(index, { label: event.target.value })}
              />
              <TextInput
                type="number"
                min={1}
                step={1}
                value={item.quantity}
                onChange={(event) => patchItem(index, { quantity: Number(event.target.value) })}
              />
              <TextInput
                type="number"
                min={0}
                step={1000}
                value={item.unitAmount}
                onChange={(event) => patchItem(index, { unitAmount: Number(event.target.value) })}
              />
              <button
                type="button"
                className="text-[12px] text-red-300"
                onClick={() =>
                  setForm((current) => ({
                    ...current,
                    items: current.items.filter((_, i) => i !== index),
                  }))
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Discount (LKR)">
            <TextInput
              type="number"
              min={0}
              value={form.content.discountAmount}
              onChange={(event) => patchContent({ discountAmount: Number(event.target.value) })}
            />
          </Field>
          <Field label="Discount label">
            <TextInput
              value={form.content.discountLabel}
              onChange={(event) => patchContent({ discountLabel: event.target.value })}
            />
          </Field>
          <Field label="Advance %">
            <TextInput
              type="number"
              min={0}
              max={100}
              value={form.content.advancePercent}
              onChange={(event) =>
                patchContent({
                  advancePercent: Number(event.target.value),
                  balancePercent: 100 - Number(event.target.value || 0),
                })
              }
            />
          </Field>
        </div>
        <div className="rounded-xl border border-white/8 bg-elevated px-4 py-3 text-sm text-white/70">
          <p>Subtotal {formatLkr(totals.subtotal)}</p>
          <p className="mt-1">Total {formatLkr(totals.total)}</p>
          <p className="mt-1">
            Advance {formatLkr(totals.advanceAmount)} · Balance {formatLkr(totals.balanceAmount)}
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-[13px] font-medium uppercase tracking-[0.14em] text-white/40">Policies</h2>
        <Field label="Estimated timeline">
          <TextArea value={form.content.timeline} onChange={(event) => patchContent({ timeline: event.target.value })} />
        </Field>
        <Field label="Revision policy">
          <TextArea
            value={form.content.revisionPolicy}
            onChange={(event) => patchContent({ revisionPolicy: event.target.value })}
          />
        </Field>
        <Field label="Client responsibilities">
          <TextArea
            value={form.content.clientResponsibilities}
            onChange={(event) => patchContent({ clientResponsibilities: event.target.value })}
          />
        </Field>
        <Field label="Exclusions">
          <TextArea value={form.content.exclusions} onChange={(event) => patchContent({ exclusions: event.target.value })} />
        </Field>
        <Field label="Terms & conditions">
          <TextArea value={form.content.terms} onChange={(event) => patchContent({ terms: event.target.value })} />
        </Field>
        <Field label="Payment terms">
          <TextArea
            value={form.content.paymentTerms}
            onChange={(event) => patchContent({ paymentTerms: event.target.value })}
          />
        </Field>
        <Field label="Client note (visible)">
          <TextArea value={form.content.clientNote} onChange={(event) => patchContent({ clientNote: event.target.value })} />
        </Field>
        <Field label="Internal note (admin only)">
          <TextArea
            value={form.content.internalNote}
            onChange={(event) => patchContent({ internalNote: event.target.value })}
          />
        </Field>
      </section>

      {error ? <p className="text-sm text-red-300">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        <AdminButton type="submit" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </AdminButton>
        {onSend ? (
          <AdminButton
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              setError("");
              void onSend(normalized())
                .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not send."))
                .finally(() => setBusy(false));
            }}
          >
            Save & send to client
          </AdminButton>
        ) : null}
      </div>
    </form>
  );
}
