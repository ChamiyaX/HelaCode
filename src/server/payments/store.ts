import {
  buildPaymentSummary,
  normalizePaymentStatus,
  resolveProjectCost,
} from "@/lib/payments/summary";
import {
  isPaymentMethod,
  isPaymentStatus,
  isPaymentType,
  paymentMethodLabels,
  paymentStatusLabels,
  paymentTypeLabels,
  type PaymentInput,
  type PaymentProjectOption,
  type PaymentRecord,
  type ProjectPaymentSummary,
} from "@/lib/payments/types";
import { computeQuotationTotals } from "@/lib/quotations/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { logProjectActivity } from "@/server/projects/activity";
import { syncProjectAfterPayment } from "@/server/projects/workflow";

type PaymentRow = {
  id: string;
  reference: string;
  project_id: string;
  quotation_id: string | null;
  amount: number | string;
  currency: string;
  payment_type: string;
  payment_method: string;
  payment_date: string | null;
  status: string;
  paid_at: string | null;
  note: string;
  created_at: string;
  updated_at: string;
  client_projects?: {
    reference?: string;
    project_name?: string;
    estimated_price?: number | string | null;
    clients?: { name?: string; business?: string } | { name?: string; business?: string }[] | null;
  } | null;
};

function firstClient(
  value: { name?: string; business?: string } | { name?: string; business?: string }[] | null | undefined,
) {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function mapPayment(row: PaymentRow): PaymentRecord {
  const normalized = String(normalizePaymentStatus(row.status));
  const status = isPaymentStatus(normalized) ? normalized : "pending";
  const project = row.client_projects;
  const client = firstClient(project?.clients);
  return {
    id: row.id,
    reference: row.reference,
    projectId: row.project_id,
    quotationId: row.quotation_id,
    amount: Number(row.amount),
    currency: "LKR",
    paymentType: isPaymentType(row.payment_type) ? row.payment_type : "other",
    paymentMethod: isPaymentMethod(row.payment_method) ? row.payment_method : "other",
    paymentDate: row.payment_date,
    status,
    paidAt: row.paid_at,
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    projectReference: project?.reference,
    projectName: project?.project_name,
    clientName: client?.name ?? client?.business,
  };
}

const selectList = `
  id, reference, project_id, quotation_id, amount, currency, payment_type, payment_method,
  payment_date, status, paid_at, note, created_at, updated_at,
  client_projects ( reference, project_name, estimated_price, clients ( name, business ) )
`;

function validateInput(input: PaymentInput) {
  if (!input.projectId) throw new Error("Choose a project.");
  if (!Number.isFinite(input.amount) || input.amount < 0) throw new Error("Enter a valid amount.");
  if (!isPaymentType(input.paymentType)) throw new Error("Invalid payment type.");
  if (!isPaymentMethod(input.paymentMethod)) throw new Error("Invalid payment method.");
  if (!isPaymentStatus(input.status)) throw new Error("Invalid payment status.");
  if (input.paymentDate && !/^\d{4}-\d{2}-\d{2}$/.test(input.paymentDate)) {
    throw new Error("Use a valid payment date (YYYY-MM-DD).");
  }
  if ((input.note ?? "").length > 4000) throw new Error("Keep notes under 4000 characters.");
}

function paidAtForStatus(status: string, paymentDate: string | null, existingPaidAt?: string | null) {
  if (status === "paid" || status === "partial") {
    if (existingPaidAt) return existingPaidAt;
    if (paymentDate) return `${paymentDate}T12:00:00+05:30`;
    return new Date().toISOString();
  }
  if (status === "pending" || status === "refunded") return null;
  return existingPaidAt ?? null;
}

export async function listAdminPayments(): Promise<PaymentRecord[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("payments")
    .select(selectList)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data as unknown as PaymentRow[] | null) ?? []).map(mapPayment);
}

export async function getAdminPayment(id: string): Promise<PaymentRecord | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("payments").select(selectList).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  return mapPayment(data as unknown as PaymentRow);
}

export async function listProjectsForPayments(): Promise<PaymentProjectOption[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("client_projects")
    .select(
      `
      id, reference, project_name, estimated_price,
      clients ( name, business ),
      quotations ( id, status, discount_amount, advance_percent, quotation_items ( quantity, unit_amount, sort_order ) )
    `,
    )
    .neq("status", "onboarding")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const client = firstClient(row.clients as { name?: string; business?: string } | { name?: string; business?: string }[]);
    const quotes = (row.quotations as {
      id?: string;
      status?: string;
      discount_amount?: number | string;
      advance_percent?: number | string;
      quotation_items?: { quantity?: number | string; unit_amount?: number | string; sort_order?: number }[] | null;
    }[] | null) ?? [];
    const accepted = quotes.find((quote) => quote.status === "accepted");
    let acceptedTotal: number | null = null;
    if (accepted) {
      const items = [...(accepted.quotation_items ?? [])]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((item) => ({
          label: "Item",
          quantity: Number(item.quantity ?? 1),
          unitAmount: Number(item.unit_amount ?? 0),
        }));
      acceptedTotal = computeQuotationTotals(items, Number(accepted.discount_amount ?? 0), Number(accepted.advance_percent ?? 50)).total;
    }
    const estimated =
      row.estimated_price === null || row.estimated_price === undefined ? null : Number(row.estimated_price);

    return {
      id: row.id as string,
      reference: row.reference as string,
      projectName: row.project_name as string,
      clientName: client?.name || client?.business || "—",
      estimatedPrice: estimated != null && Number.isFinite(estimated) ? estimated : null,
      acceptedQuotationId: accepted?.id ?? null,
      acceptedQuotationTotal: acceptedTotal,
    };
  });
}

export async function getProjectPaymentSummary(projectId: string): Promise<ProjectPaymentSummary> {
  const supabase = await createSupabaseServerClient();
  const { data: project, error } = await supabase
    .from("client_projects")
    .select(
      `
      estimated_price,
      quotations ( id, status, discount_amount, advance_percent, quotation_items ( quantity, unit_amount, sort_order ) ),
      payments ( amount, status )
    `,
    )
    .eq("id", projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!project) throw new Error("Project not found.");

  const quotes = (project.quotations as {
    status?: string;
    discount_amount?: number | string;
    advance_percent?: number | string;
    quotation_items?: { quantity?: number | string; unit_amount?: number | string; sort_order?: number }[] | null;
  }[] | null) ?? [];
  const accepted = quotes.find((quote) => quote.status === "accepted");
  let acceptedTotal: number | null = null;
  if (accepted) {
    const items = [...(accepted.quotation_items ?? [])].map((item) => ({
      label: "Item",
      quantity: Number(item.quantity ?? 1),
      unitAmount: Number(item.unit_amount ?? 0),
    }));
    acceptedTotal = computeQuotationTotals(items, Number(accepted.discount_amount ?? 0), Number(accepted.advance_percent ?? 50)).total;
  }

  const estimated =
    project.estimated_price === null || project.estimated_price === undefined
      ? null
      : Number(project.estimated_price);

  return buildPaymentSummary({
    projectCost: resolveProjectCost({
      estimatedPrice: estimated != null && Number.isFinite(estimated) ? estimated : null,
      acceptedQuotationTotal: acceptedTotal,
    }),
    payments: ((project.payments as { amount?: number | string; status?: string }[] | null) ?? []).map((row) => ({
      amount: row.amount ?? 0,
      status: normalizePaymentStatus(String(row.status ?? "pending")),
    })),
  });
}

export async function createPayment(input: PaymentInput): Promise<PaymentRecord> {
  validateInput(input);
  const supabase = await createSupabaseServerClient();

  const { data: project, error: projectError } = await supabase
    .from("client_projects")
    .select("id")
    .eq("id", input.projectId)
    .maybeSingle();
  if (projectError || !project) throw new Error("Project not found.");

  const paidAt = paidAtForStatus(input.status, input.paymentDate);
  const { data, error } = await supabase
    .from("payments")
    .insert({
      reference: "",
      project_id: input.projectId,
      quotation_id: input.quotationId || null,
      amount: Math.round(input.amount * 100) / 100,
      currency: "LKR",
      payment_type: input.paymentType,
      payment_method: input.paymentMethod,
      payment_date: input.paymentDate,
      status: input.status,
      paid_at: paidAt,
      note: (input.note ?? "").trim(),
    })
    .select(selectList)
    .single();
  if (error || !data) throw new Error(error?.message ?? "Could not record payment.");

  const payment = mapPayment(data as unknown as PaymentRow);
  await logProjectActivity({
    projectId: input.projectId,
    actor: "admin",
    action: "payment.recorded",
    summary: `Recorded ${paymentTypeLabels[payment.paymentType].toLowerCase()} payment ${payment.reference} · ${paymentStatusLabels[payment.status]} · ${payment.amount}`,
    meta: {
      paymentId: payment.id,
      reference: payment.reference,
      amount: payment.amount,
      status: payment.status,
      paymentType: payment.paymentType,
      paymentMethod: payment.paymentMethod,
    },
  });

  // Advance workflow only when admin explicitly records paid/partial — never auto-marks payment.
  const nextStatus = await syncProjectAfterPayment({
    projectId: payment.projectId,
    paymentType: payment.paymentType,
    paymentStatus: payment.status,
  });
  if (nextStatus) {
    await logProjectActivity({
      projectId: payment.projectId,
      actor: "system",
      action: "workflow.advanced",
      summary: `Project advanced to ${nextStatus} after ${paymentTypeLabels[payment.paymentType].toLowerCase()} payment ${payment.reference}`,
      meta: { paymentId: payment.id, status: nextStatus },
    });
  }

  if (payment.status === "paid" || payment.status === "partial") {
    try {
      const { applyProjectPaymentToInvoice } = await import("@/server/invoices/store");
      const invoiceNumber = await applyProjectPaymentToInvoice({
        projectId: payment.projectId,
        amount: payment.amount,
        paymentDate: payment.paymentDate ?? "",
        paymentMethod: payment.paymentMethod,
        paymentReference: payment.reference,
      });
      if (invoiceNumber) {
        const note = [payment.note, `Applied to Invoice ${invoiceNumber}`].filter(Boolean).join(" - ").slice(0, 500);
        await supabase.from("payments").update({ note }).eq("id", payment.id);
        payment.note = note;
      }
    } catch (invoiceError) {
      console.error("[payments] could not apply payment to invoice", invoiceError);
    }
  }

  const { notifyPaymentRecorded } = await import("@/server/notifications/events");
  const { formatLkr } = await import("@/lib/pricing/format");
  notifyPaymentRecorded({
    projectId: payment.projectId,
    paymentId: payment.id,
    reference: payment.reference,
    amountLabel: formatLkr(payment.amount),
    statusLabel: paymentStatusLabels[payment.status],
  });

  return payment;
}

export async function updatePayment(id: string, input: Omit<PaymentInput, "projectId"> & { projectId?: string }): Promise<PaymentRecord> {
  const existing = await getAdminPayment(id);
  if (!existing) throw new Error("Payment not found.");

  const merged: PaymentInput = {
    projectId: existing.projectId,
    quotationId: input.quotationId !== undefined ? input.quotationId : existing.quotationId,
    amount: input.amount,
    paymentType: input.paymentType,
    paymentMethod: input.paymentMethod,
    paymentDate: input.paymentDate,
    status: input.status,
    note: input.note,
  };
  validateInput(merged);

  const supabase = await createSupabaseServerClient();
  const paidAt = paidAtForStatus(merged.status, merged.paymentDate, existing.paidAt);
  const { error } = await supabase
    .from("payments")
    .update({
      quotation_id: merged.quotationId || null,
      amount: Math.round(merged.amount * 100) / 100,
      payment_type: merged.paymentType,
      payment_method: merged.paymentMethod,
      payment_date: merged.paymentDate,
      status: merged.status,
      paid_at: paidAt,
      note: (merged.note ?? "").trim(),
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  await logProjectActivity({
    projectId: existing.projectId,
    actor: "admin",
    action: "payment.updated",
    summary: `Updated payment ${existing.reference} → ${paymentStatusLabels[merged.status]} (${paymentMethodLabels[merged.paymentMethod]})`,
    meta: { paymentId: id, status: merged.status, amount: merged.amount },
  });

  const nextStatus = await syncProjectAfterPayment({
    projectId: existing.projectId,
    paymentType: merged.paymentType,
    paymentStatus: merged.status,
  });
  if (nextStatus) {
    await logProjectActivity({
      projectId: existing.projectId,
      actor: "system",
      action: "workflow.advanced",
      summary: `Project advanced to ${nextStatus} after payment ${existing.reference} marked ${paymentStatusLabels[merged.status]}`,
      meta: { paymentId: id, status: nextStatus },
    });
  }

  if (merged.status !== existing.status) {
    const { notifyPaymentRecorded } = await import("@/server/notifications/events");
    const { formatLkr } = await import("@/lib/pricing/format");
    notifyPaymentRecorded({
      projectId: existing.projectId,
      paymentId: id,
      reference: existing.reference,
      amountLabel: formatLkr(merged.amount),
      statusLabel: paymentStatusLabels[merged.status],
    });
  }

  const fresh = await getAdminPayment(id);
  if (!fresh) throw new Error("Could not reload payment.");
  return fresh;
}

export async function deletePayment(id: string) {
  const existing = await getAdminPayment(id);
  if (!existing) throw new Error("Payment not found.");
  const { removeInvoicePaymentForProjectPayment } = await import("@/server/invoices/store");
  await removeInvoicePaymentForProjectPayment({
    note: existing.note,
    amount: existing.amount,
    paymentDate: existing.paymentDate,
    reference: existing.reference,
  });
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("payments").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await logProjectActivity({
    projectId: existing.projectId,
    actor: "admin",
    action: "payment.deleted",
    summary: `Deleted payment ${existing.reference} (${existing.amount})`,
    meta: { reference: existing.reference, amount: existing.amount, status: existing.status },
  });
}
