"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { AdminButton } from "@/admin/ui/chrome";
import { Field, Select, TextArea, TextInput } from "@/admin/ui/fields";
import { formatLkr } from "@/lib/pricing/format";
import {
  paymentMethodLabels,
  paymentMethods,
  paymentStatusLabels,
  paymentStatuses,
  paymentTypeLabels,
  paymentTypes,
  type PaymentMethod,
  type PaymentProjectOption,
  type PaymentRecord,
  type PaymentStatus,
  type PaymentType,
} from "@/lib/payments/types";

export type PaymentFormValues = {
  projectId: string;
  amount: string;
  paymentType: PaymentType;
  paymentMethod: PaymentMethod;
  paymentDate: string;
  status: PaymentStatus;
  note: string;
};

function todayLocal() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function PaymentForm({
  projects,
  initial,
  paymentId,
  lockedProjectId,
}: {
  projects: PaymentProjectOption[];
  initial?: Partial<PaymentFormValues>;
  paymentId?: string;
  lockedProjectId?: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<PaymentFormValues>({
    projectId: lockedProjectId || initial?.projectId || "",
    amount: initial?.amount ?? "",
    paymentType: initial?.paymentType ?? "advance",
    paymentMethod: initial?.paymentMethod ?? "bank_transfer",
    paymentDate: initial?.paymentDate || todayLocal(),
    status: initial?.status ?? "pending",
    note: initial?.note ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const selected = useMemo(
    () => projects.find((project) => project.id === form.projectId),
    [projects, form.projectId],
  );

  function patch(partial: Partial<PaymentFormValues>) {
    setForm((current) => ({ ...current, ...partial }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      projectId: form.projectId,
      amount: Number(form.amount),
      paymentType: form.paymentType,
      paymentMethod: form.paymentMethod,
      paymentDate: form.paymentDate || null,
      status: form.status,
      note: form.note,
      quotationId: selected?.acceptedQuotationId ?? null,
    };
    try {
      if (paymentId) {
        const updated = await adminJson<PaymentRecord>(`/api/admin/payments/${paymentId}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
        router.push(`/admin/payments/${updated.id}`);
        router.refresh();
      } else {
        const created = await adminJson<PaymentRecord>("/api/admin/payments", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        router.push(`/admin/payments/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-2xl space-y-5 rounded-xl border border-white/8 bg-graphite p-5 sm:p-6">
      <Field label="Project" hint="Payment reference (HC-INV-…) is assigned automatically on save.">
        <Select
          value={form.projectId}
          disabled={Boolean(lockedProjectId) || Boolean(paymentId)}
          onChange={(event) => patch({ projectId: event.target.value })}
          required
        >
          <option value="">Select a project…</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.reference} · {project.projectName} · {project.clientName}
            </option>
          ))}
        </Select>
      </Field>

      {selected ? (
        <p className="text-sm text-white/50">
          Project cost guide:{" "}
          {selected.acceptedQuotationTotal != null
            ? formatLkr(selected.acceptedQuotationTotal)
            : selected.estimatedPrice != null
              ? formatLkr(selected.estimatedPrice)
              : "Custom quote"}
          {selected.acceptedQuotationTotal != null ? " (accepted quotation)" : " (estimate)"}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (LKR)">
          <TextInput
            type="number"
            min={0}
            step="0.01"
            required
            value={form.amount}
            onChange={(event) => patch({ amount: event.target.value })}
            placeholder="40000"
          />
        </Field>
        <Field label="Payment date">
          <TextInput
            type="date"
            value={form.paymentDate}
            onChange={(event) => patch({ paymentDate: event.target.value })}
          />
        </Field>
        <Field label="Payment type">
          <Select
            value={form.paymentType}
            onChange={(event) => patch({ paymentType: event.target.value as PaymentType })}
          >
            {paymentTypes.map((type) => (
              <option key={type} value={type}>
                {paymentTypeLabels[type]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Payment method">
          <Select
            value={form.paymentMethod}
            onChange={(event) => patch({ paymentMethod: event.target.value as PaymentMethod })}
          >
            {paymentMethods.map((method) => (
              <option key={method} value={method}>
                {paymentMethodLabels[method]}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Status"
          hint="Defaults to Pending. Choose Paid only after you confirm the transfer — nothing auto-marks payments paid."
        >
          <Select
            value={form.status}
            onChange={(event) => patch({ status: event.target.value as PaymentStatus })}
          >
            {paymentStatuses.map((status) => (
              <option key={status} value={status}>
                {paymentStatusLabels[status]}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field
        label="Notes"
        hint="Admin only. Do not store bank account numbers, card PANs, or other credentials."
      >
        <TextArea
          value={form.note}
          onChange={(event) => patch({ note: event.target.value })}
          placeholder="Bank slip ref, cash received by, etc."
        />
      </Field>

      {error ? <p className="text-sm text-red-300">{error}</p> : null}

      <div className="flex flex-wrap gap-3">
        <AdminButton type="submit" disabled={busy || !form.projectId}>
          {busy ? "Saving…" : paymentId ? "Save payment" : "Record payment"}
        </AdminButton>
        <AdminButton href="/admin/payments" variant="ghost">
          Cancel
        </AdminButton>
      </div>
    </form>
  );
}
