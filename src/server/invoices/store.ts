import { classifyProjectPayment, planProjectInvoice } from "@/lib/invoices/project-billing";
import { computeInvoiceTotals, resolveInvoiceStatus } from "@/lib/invoices/totals";
import { sumPaidAmount } from "@/lib/payments/summary";
import { computeQuotationTotals } from "@/lib/quotations/types";
import {
  displayProjectReference,
  isInvoicePaymentMethod,
  isInvoiceStatus,
  isInvoiceType,
  type InvoiceClientOption,
  type InvoiceDraftInput,
  type InvoiceEvent,
  type InvoiceItem,
  type InvoicePayment,
  type InvoicePaymentInput,
  type InvoicePaymentMethod,
  type InvoiceProjectOption,
  type InvoiceRecord,
  type InvoiceStatus,
} from "@/lib/invoices/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { logProjectActivity } from "@/server/projects/activity";
import { syncProjectAfterPayment } from "@/server/projects/workflow";

const selectInvoice = `
  id, number, invoice_type, project_id, client_id, status,
  client_name, company_name, phone, email, billing_address,
  project_reference, project_details, invoice_date, due_date,
  notes, payment_terms, discount_amount, tax_enabled, tax_rate, currency,
  issued_at, created_at, updated_at,
  invoice_items ( label, quantity, unit_amount, sort_order ),
  invoice_payments ( id, amount, payment_date, payment_method, payment_reference, notes, created_at ),
  invoice_events ( id, action, summary, created_at )
`;

type ItemRow = { label: string; quantity: number | string; unit_amount: number | string; sort_order: number };
type PaymentRow = {
  id: string;
  amount: number | string;
  payment_date: string;
  payment_method: string;
  payment_reference: string;
  notes: string;
  created_at: string;
};
type EventRow = { id: string; action: string; summary: string; created_at: string };
type InvoiceRow = {
  id: string;
  number: string;
  invoice_type: string;
  project_id: string | null;
  client_id: string | null;
  status: string;
  client_name: string;
  company_name: string;
  phone: string;
  email: string;
  billing_address: string;
  project_reference: string;
  project_details: string;
  invoice_date: string;
  due_date: string | null;
  notes: string;
  payment_terms: string;
  discount_amount: number | string;
  tax_enabled: boolean;
  tax_rate: number | string;
  currency: string;
  issued_at: string | null;
  created_at: string;
  updated_at: string;
  invoice_items?: ItemRow[] | null;
  invoice_payments?: PaymentRow[] | null;
  invoice_events?: EventRow[] | null;
};

function num(value: number | string | null | undefined) {
  const parsed = typeof value === "number" ? value : Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function todayColombo() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
}

/** Default payment window for new invoices. */
const DEFAULT_DUE_DAYS = 7;

function addDays(isoDate: string, days: number) {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function money(value: number) {
  return Math.round(value * 100) / 100;
}

function mapInvoice(row: InvoiceRow): InvoiceRecord {
  const items: InvoiceItem[] = [...(row.invoice_items ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((item) => {
      const quantity = num(item.quantity);
      const unitAmount = num(item.unit_amount);
      return { label: item.label, quantity, unitAmount, lineTotal: Math.round(quantity * unitAmount * 100) / 100 };
    });
  const payments: InvoicePayment[] = [...(row.invoice_payments ?? [])]
    .sort((a, b) => a.payment_date.localeCompare(b.payment_date))
    .map((payment) => ({
      id: payment.id,
      amount: num(payment.amount),
      paymentDate: payment.payment_date,
      paymentMethod: isInvoicePaymentMethod(payment.payment_method) ? payment.payment_method : "other",
      paymentReference: payment.payment_reference ?? "",
      notes: payment.notes ?? "",
      createdAt: payment.created_at,
    }));
  const events: InvoiceEvent[] = [...(row.invoice_events ?? [])]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((event) => ({
      id: event.id,
      action: event.action,
      summary: event.summary,
      createdAt: event.created_at,
    }));
  const stored: InvoiceStatus = isInvoiceStatus(row.status) ? row.status : "draft";
  const totals = computeInvoiceTotals({
    items,
    discountAmount: num(row.discount_amount),
    taxEnabled: Boolean(row.tax_enabled),
    taxRate: num(row.tax_rate),
    amountPaid: payments.reduce((sum, payment) => sum + payment.amount, 0),
  });
  const status = resolveInvoiceStatus({
    stored,
    dueDate: row.due_date,
    total: totals.total,
    amountPaid: totals.amountPaid,
    paymentCount: payments.length,
    today: todayColombo(),
  });
  return {
    id: row.id,
    number: row.number,
    invoiceType: isInvoiceType(row.invoice_type) ? row.invoice_type : "custom",
    status,
    projectId: row.project_id,
    clientId: row.client_id,
    clientName: row.client_name ?? "",
    companyName: row.company_name ?? "",
    phone: row.phone ?? "",
    email: row.email ?? "",
    billingAddress: row.billing_address ?? "",
    projectReference: displayProjectReference(row.project_reference),
    projectDetails: row.project_details ?? "",
    invoiceDate: row.invoice_date,
    dueDate: row.due_date,
    notes: row.notes ?? "",
    paymentTerms: row.payment_terms ?? "",
    taxEnabled: Boolean(row.tax_enabled),
    taxRate: num(row.tax_rate),
    currency: "LKR",
    issuedAt: row.issued_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
    payments,
    events,
    ...totals,
  };
}

async function adminClient() {
  return createSupabaseServerClient();
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function cleanItems(items: InvoiceDraftInput["items"]) {
  const cleaned = (Array.isArray(items) ? items : [])
    .map((item) => ({
      label: String(item.label ?? "").trim().slice(0, 180),
      quantity: money(Number(item.quantity) || 0),
      unit_amount: money(Number(item.unitAmount) || 0),
    }))
    .filter((item) => item.label.length > 0);
  for (const item of cleaned) {
    if (item.quantity <= 0) throw new Error(`Enter a quantity greater than 0 for "${item.label}".`);
    if (item.unit_amount < 0) throw new Error(`The amount for "${item.label}" cannot be negative.`);
  }
  return cleaned.map((item, index) => ({ ...item, sort_order: index }));
}

function assertDraft(input: InvoiceDraftInput) {
  if (!String(input.clientName ?? "").trim()) throw new Error("Enter the client name.");
  if (!input.invoiceDate || !ISO_DATE.test(input.invoiceDate)) throw new Error("Enter the invoice date.");
  if (input.dueDate && !ISO_DATE.test(input.dueDate)) throw new Error("Enter a valid due date.");
  if (input.dueDate && input.dueDate < input.invoiceDate) {
    throw new Error("The due date cannot be before the invoice date.");
  }
  const items = cleanItems(input.items);
  if (!items.length) throw new Error("Add at least one invoice item with a description.");
  const discount = Number(input.discountAmount) || 0;
  if (discount < 0) throw new Error("Discount cannot be negative.");
  const subtotal = money(items.reduce((sum, item) => sum + item.quantity * item.unit_amount, 0));
  if (discount > subtotal) throw new Error("The discount cannot be more than the subtotal.");
  const rate = Number(input.taxRate) || 0;
  if (input.taxEnabled && (rate < 0 || rate > 100)) throw new Error("Tax rate must be between 0 and 100.");
  return items;
}

async function replaceItems(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  invoiceId: string,
  items: ReturnType<typeof cleanItems>,
) {
  const { error: deleteError } = await supabase.from("invoice_items").delete().eq("invoice_id", invoiceId);
  if (deleteError) throw new Error(deleteError.message);
  const { error } = await supabase.from("invoice_items").insert(items.map((item) => ({ ...item, invoice_id: invoiceId })));
  if (error) throw new Error(error.message);
}

async function loadInvoice(
  supabase: Awaited<ReturnType<typeof adminClient>> | ReturnType<typeof createServiceClient>,
  id: string,
) {
  const { data, error } = await supabase.from("invoices").select(selectInvoice).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapInvoice(data as unknown as InvoiceRow) : null;
}

async function writeEvent(
  supabase: Awaited<ReturnType<typeof adminClient>> | ReturnType<typeof createServiceClient>,
  invoiceId: string,
  action: string,
  summary: string,
  meta: Record<string, unknown> = {},
) {
  await supabase.from("invoice_events").insert({ invoice_id: invoiceId, action, summary, meta });
}

export async function listInvoiceOptions(): Promise<{
  projects: InvoiceProjectOption[];
  clients: InvoiceClientOption[];
}> {
  const supabase = await adminClient();
  const [{ data: projects, error: projectError }, { data: clients, error: clientError }] = await Promise.all([
    supabase
      .from("client_projects")
      .select("id, reference, project_name, requirements, phone, email, client_id, clients(name, business, phone, email)")
      .order("created_at", { ascending: false })
      .limit(200),
    supabase.from("clients").select("id, name, business, phone, email").order("name").limit(200),
  ]);
  if (projectError) throw new Error(projectError.message);
  if (clientError) throw new Error(clientError.message);

  return {
    projects: (projects ?? []).map((row) => {
      const client = Array.isArray(row.clients) ? row.clients[0] : row.clients;
      return {
        id: row.id as string,
        reference: row.reference as string,
        projectName: row.project_name as string,
        projectDetails: (row.requirements as string) || "",
        clientId: (row.client_id as string | null) ?? null,
        clientName: client?.name || "",
        companyName: client?.business || "",
        phone: (row.phone as string) || client?.phone || "",
        email: (row.email as string) || client?.email || "",
      };
    }),
    clients: (clients ?? []).map((row) => ({
      id: row.id as string,
      name: row.name as string,
      companyName: (row.business as string) || "",
      phone: (row.phone as string) || "",
      email: (row.email as string) || "",
    })),
  };
}

export async function listAdminInvoices(): Promise<InvoiceRecord[]> {
  const supabase = await adminClient();
  const { data, error } = await supabase.from("invoices").select(selectInvoice).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as InvoiceRow[]).map(mapInvoice);
}

export async function getAdminInvoice(id: string) {
  const supabase = await adminClient();
  return loadInvoice(supabase, id);
}

type AcceptedQuotation = {
  id: string;
  number: string;
  total: number;
  advanceAmount: number;
  advancePercent: number;
  paymentTerms: string;
};

/** The accepted quotation is the source of truth for what a project invoice should bill. */
async function loadAcceptedQuotation(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  projectId: string,
): Promise<AcceptedQuotation | null> {
  const { data, error } = await supabase
    .from("quotations")
    .select(
      "id, number, version, discount_amount, advance_percent, payment_terms, quotation_items ( label, quantity, unit_amount, sort_order )",
    )
    .eq("project_id", projectId)
    .eq("status", "accepted")
    .order("version", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const items = [...((data.quotation_items as ItemRow[] | null) ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((item) => ({ label: item.label, quantity: num(item.quantity), unitAmount: num(item.unit_amount) }));
  const advancePercent = num(data.advance_percent as number | string) || 50;
  const totals = computeQuotationTotals(items, num(data.discount_amount as number | string), advancePercent);
  return {
    id: data.id as string,
    number: data.number as string,
    total: totals.total,
    advanceAmount: totals.advanceAmount,
    advancePercent,
    paymentTerms: String(data.payment_terms ?? "").trim(),
  };
}

async function invoicedForProject(supabase: Awaited<ReturnType<typeof adminClient>>, projectId: string) {
  const { data, error } = await supabase
    .from("invoices")
    .select("discount_amount, tax_enabled, tax_rate, invoice_items ( quantity, unit_amount )")
    .eq("project_id", projectId)
    .neq("status", "cancelled");
  if (error) throw new Error(error.message);
  return (data ?? []).reduce((sum, row) => {
    const items = ((row.invoice_items as ItemRow[] | null) ?? []).map((item) => ({
      label: "",
      quantity: num(item.quantity),
      unitAmount: num(item.unit_amount),
    }));
    return (
      sum +
      computeInvoiceTotals({
        items,
        discountAmount: num(row.discount_amount as number | string),
        taxEnabled: Boolean(row.tax_enabled),
        taxRate: num(row.tax_rate as number | string),
        amountPaid: 0,
      }).total
    );
  }, 0);
}

const PROJECT_METHOD_TO_INVOICE: Record<string, InvoicePaymentMethod> = {
  bank_transfer: "bank_transfer",
  cash: "cash",
  card: "card",
};

/**
 * Pull payments already recorded on the project (Payments page) into this invoice, so billing a
 * project that already has money against it shows the right paid / balance figures.
 * Allocation is tracked by `invoice_payments.payment_reference` = project payment reference, so each
 * project payment is only ever applied once, and a payment larger than the balance is applied in part.
 * Payments created from an invoice ("Invoice HC-INV-… - ref …") are already allocated and skipped.
 */
async function allocateProjectPayments(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  invoiceId: string,
): Promise<number> {
  const invoice = await loadInvoice(supabase, invoiceId);
  // Only project invoices bill the quotation, so only they absorb money already paid on the project.
  // A custom invoice linked to a project (e.g. extra hosting) must not swallow the project's advance.
  if (!invoice || !invoice.projectId || invoice.invoiceType !== "project") return 0;
  if (invoice.status === "cancelled" || invoice.status === "paid") return 0;
  let remaining = Math.round((invoice.total - invoice.amountPaid) * 100) / 100;
  if (remaining <= 0) return 0;

  const { data: rows, error } = await supabase
    .from("payments")
    .select("id, reference, amount, payment_date, payment_method, status, note, created_at")
    .eq("project_id", invoice.projectId)
    .in("status", ["paid", "partial"]);
  if (error) throw new Error(error.message);
  const payments = ((rows ?? []) as {
    id: string;
    reference: string;
    amount: number | string;
    payment_date: string | null;
    payment_method: string;
    note: string | null;
    created_at: string;
  }[])
    .filter((row) => !String(row.note ?? "").startsWith("Invoice HC-INV-"))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (!payments.length) return 0;

  const { data: used, error: usedError } = await supabase
    .from("invoice_payments")
    .select("payment_reference, amount")
    .in("payment_reference", payments.map((row) => row.reference));
  if (usedError) throw new Error(usedError.message);
  const allocated = new Map<string, number>();
  for (const row of used ?? []) {
    const key = String(row.payment_reference);
    allocated.set(key, (allocated.get(key) ?? 0) + Number(row.amount));
  }

  let applied = 0;
  for (const payment of payments) {
    if (remaining <= 0) break;
    const free = Math.round((Number(payment.amount) - (allocated.get(payment.reference) ?? 0)) * 100) / 100;
    if (free <= 0) continue;
    const amount = Math.min(free, remaining);
    const { error: insertError } = await supabase.from("invoice_payments").insert({
      invoice_id: invoiceId,
      amount,
      payment_date: payment.payment_date || todayColombo(),
      payment_method: PROJECT_METHOD_TO_INVOICE[payment.payment_method] ?? "other",
      payment_reference: payment.reference,
      notes: `Applied from project payment ${payment.reference}.`,
    });
    if (insertError) throw new Error(insertError.message);
    const note = String(payment.note ?? "");
    if (!note.includes(`Invoice ${invoice.number}`)) {
      await supabase
        .from("payments")
        .update({ note: [note, `Applied to Invoice ${invoice.number}`].filter(Boolean).join(" - ").slice(0, 500) })
        .eq("id", payment.id);
    }
    remaining = Math.round((remaining - amount) * 100) / 100;
    applied = Math.round((applied + amount) * 100) / 100;
  }
  if (applied > 0) {
    await refreshInvoiceStatus(supabase, invoiceId);
    await writeEvent(supabase, invoiceId, "payment", `Applied Rs. ${applied.toLocaleString("en-LK")} already paid on the project.`, {
      amount: applied,
    });
  }
  return applied;
}

/**
 * Undo payment links so the money can be applied to another invoice.
 * - draft: removes payments that were auto-applied from the project (drafts cannot take payments),
 *   so a re-allocation after editing never applies more than the new total.
 * - cancel: removes every payment row from the cancelled invoice and frees the matching project
 *   payments, so the next invoice for the project picks them up instead of the money being stranded.
 * Project payments themselves are never deleted: they record money that was really received.
 */
async function releaseProjectPayments(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  invoice: InvoiceRecord,
  mode: "draft" | "cancel",
): Promise<number> {
  if (!invoice.projectId || !invoice.payments.length) return 0;
  const linked = await findLinkedProjectPayments(supabase, invoice.projectId, invoice.number);
  for (const row of linked) {
    const fromInvoice = row.note.startsWith(`Invoice ${invoice.number}`);
    if (fromInvoice && mode !== "cancel") continue;
    const rest = stripInvoiceTag(row.note, invoice.number);
    const note = fromInvoice
      ? [`Released from cancelled invoice ${invoice.number}`, rest].filter(Boolean).join(" - ")
      : rest;
    const { error } = await supabase.from("payments").update({ note: note.slice(0, 500) }).eq("id", row.id);
    if (error) throw new Error(error.message);
  }
  const { error } = await supabase.from("invoice_payments").delete().eq("invoice_id", invoice.id);
  if (error) throw new Error(error.message);
  return money(invoice.payments.reduce((sum, payment) => sum + payment.amount, 0));
}

export async function createProjectInvoice(projectId: string) {
  const options = await listInvoiceOptions();
  const project = options.projects.find((item) => item.id === projectId);
  if (!project) throw new Error("Choose an existing project.");
  const supabase = await adminClient();

  const quote = await loadAcceptedQuotation(supabase, project.id);
  const baseLabel = project.projectName || "Project services";
  let label = baseLabel;
  let amount = 0;
  let notes = "";
  let paymentTerms = "Payment is due by the date on this invoice.";
  if (quote) {
    const plan = planProjectInvoice({
      quoteTotal: quote.total,
      advanceAmount: quote.advanceAmount,
      invoicedBefore: await invoicedForProject(supabase, project.id),
    });
    amount = plan.amount;
    label =
      plan.kind === "advance"
        ? `${baseLabel} - Advance payment (${quote.advancePercent}%)`
        : `${baseLabel} - Balance payment`;
    notes = `Billed against accepted quotation ${quote.number}.`;
    if (quote.paymentTerms) paymentTerms = quote.paymentTerms;
  }

  const invoiceDate = todayColombo();
  const { data, error } = await supabase
    .from("invoices")
    .insert({
      number: "",
      invoice_type: "project",
      project_id: project.id,
      client_id: project.clientId,
      status: "draft",
      client_name: project.clientName,
      company_name: project.companyName,
      phone: project.phone,
      email: project.email,
      project_reference: project.reference,
      project_details: project.projectDetails,
      invoice_date: invoiceDate,
      due_date: addDays(invoiceDate, DEFAULT_DUE_DAYS),
      notes,
      payment_terms: paymentTerms,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message || "Could not create the invoice.");
  const { error: itemError } = await supabase.from("invoice_items").insert({
    invoice_id: data.id,
    label,
    quantity: 1,
    unit_amount: amount,
    sort_order: 0,
  });
  if (itemError) {
    await supabase.from("invoices").delete().eq("id", data.id);
    throw new Error(itemError.message);
  }
  await allocateProjectPayments(supabase, data.id as string);
  const created = await loadInvoice(supabase, data.id as string);
  if (!created) throw new Error("Could not load the invoice.");
  return created;
}

export async function createCustomInvoice(input: InvoiceDraftInput) {
  const items = assertDraft({ ...input, invoiceType: "custom" });
  const supabase = await adminClient();
  const projectId: string | null = input.projectId || null;
  let clientId: string | null = input.clientId || null;
  let projectReference = input.projectReference.trim();
  if (projectId) {
    const options = await listInvoiceOptions();
    const project = options.projects.find((item) => item.id === projectId);
    if (!project) throw new Error("The selected project could not be found.");
    clientId = project.clientId;
    projectReference = project.reference;
  }
  const { data, error } = await supabase
    .from("invoices")
    .insert({
      number: "",
      invoice_type: "custom",
      project_id: projectId,
      client_id: clientId,
      status: "draft",
      client_name: input.clientName.trim(),
      company_name: input.companyName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      billing_address: input.billingAddress.trim(),
      project_reference: projectReference,
      project_details: input.projectDetails.trim(),
      invoice_date: input.invoiceDate,
      due_date: input.dueDate || null,
      notes: input.notes.trim(),
      payment_terms: input.paymentTerms.trim(),
      discount_amount: Math.max(0, Number(input.discountAmount) || 0),
      tax_enabled: Boolean(input.taxEnabled),
      tax_rate: Math.max(0, Number(input.taxRate) || 0),
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message || "Could not create the invoice.");
  try {
    await replaceItems(supabase, data.id as string, items);
  } catch (itemError) {
    await supabase.from("invoices").delete().eq("id", data.id);
    throw itemError;
  }
  const created = await loadInvoice(supabase, data.id as string);
  if (!created) throw new Error("Could not load the invoice.");
  return created;
}

export async function updateDraftInvoice(id: string, input: InvoiceDraftInput) {
  const existing = await getAdminInvoice(id);
  if (!existing) throw new Error("Invoice not found.");
  if (existing.status !== "draft") throw new Error("Only draft invoices can be edited.");
  const items = assertDraft(input);
  const supabase = await adminClient();
  const { error } = await supabase
    .from("invoices")
    .update({
      client_name: input.clientName.trim(),
      company_name: input.companyName.trim(),
      phone: input.phone.trim(),
      email: input.email.trim(),
      billing_address: input.billingAddress.trim(),
      project_reference: existing.invoiceType === "project" ? existing.projectReference : input.projectReference.trim(),
      project_details: input.projectDetails.trim(),
      invoice_date: input.invoiceDate,
      due_date: input.dueDate || null,
      notes: input.notes.trim(),
      payment_terms: input.paymentTerms.trim(),
      discount_amount: Math.max(0, Number(input.discountAmount) || 0),
      tax_enabled: Boolean(input.taxEnabled),
      tax_rate: Math.max(0, Number(input.taxRate) || 0),
      client_id: input.clientId === undefined ? existing.clientId : input.clientId,
      project_id: existing.invoiceType === "project" ? existing.projectId : input.projectId || null,
    })
    .eq("id", id)
    .eq("status", "draft");
  if (error) throw new Error(error.message);
  await replaceItems(supabase, id, items);
  // Re-apply project payments against the new total (an edit may have lowered it).
  await releaseProjectPayments(supabase, existing, "draft");
  await allocateProjectPayments(supabase, id);
  const updated = await loadInvoice(supabase, id);
  if (!updated) throw new Error("Could not load the invoice.");
  return updated;
}

export async function issueInvoice(id: string) {
  const existing = await getAdminInvoice(id);
  if (!existing) throw new Error("Invoice not found.");
  if (existing.status !== "draft") throw new Error("This invoice has already been issued.");
  if (!existing.items.length) throw new Error("Add at least one invoice item before issuing.");
  if (!existing.clientName.trim()) throw new Error("Enter the client name before issuing.");
  if (existing.dueDate && existing.dueDate < existing.invoiceDate) {
    throw new Error("The due date cannot be before the invoice date.");
  }
  if (existing.total <= 0) {
    throw new Error("The invoice total is Rs. 0. Enter the amount to bill before issuing.");
  }
  const supabase = await adminClient();
  await allocateProjectPayments(supabase, id);
  const current = (await loadInvoice(supabase, id)) ?? existing;
  const next = resolveInvoiceStatus({
    stored: "issued",
    dueDate: current.dueDate,
    total: current.total,
    amountPaid: current.amountPaid,
    paymentCount: current.payments.length,
  });
  const { error } = await supabase
    .from("invoices")
    .update({ status: next, issued_at: new Date().toISOString() })
    .eq("id", id)
    .eq("status", "draft");
  if (error) throw new Error(error.message);
  await writeEvent(supabase, id, "issued", `Invoice ${existing.number} issued.`, {
    total: existing.total,
    status: next,
  });
  if (existing.projectId) {
    await logProjectActivity({
      projectId: existing.projectId,
      actor: "admin",
      action: "invoice.issued",
      summary: `Invoice ${existing.number} issued`,
      meta: { invoiceId: id },
    });
  }
  const updated = await loadInvoice(supabase, id);
  if (!updated) throw new Error("Could not load the invoice.");
  return updated;
}

export async function cancelInvoice(id: string) {
  const existing = await getAdminInvoice(id);
  if (!existing) throw new Error("Invoice not found.");
  if (existing.status === "draft") throw new Error("Delete is not required. Leave the draft unissued, or issue it first.");
  if (existing.status === "paid" || existing.status === "cancelled") {
    throw new Error("This invoice cannot be cancelled.");
  }
  const supabase = await adminClient();
  const { error } = await supabase.from("invoices").update({ status: "cancelled" }).eq("id", id);
  if (error) throw new Error(error.message);
  const released = await releaseProjectPayments(supabase, existing, "cancel");
  await writeEvent(
    supabase,
    id,
    "cancelled",
    released > 0
      ? `Invoice ${existing.number} cancelled. Rs. ${released.toLocaleString("en-LK")} already paid stays on the project and will be applied to its next invoice.`
      : `Invoice ${existing.number} cancelled.`,
    { released },
  );
  if (existing.projectId) {
    await logProjectActivity({
      projectId: existing.projectId,
      actor: "admin",
      action: "invoice.cancelled",
      summary: `Invoice ${existing.number} cancelled`,
      meta: { invoiceId: id, released },
    });
  }
  const updated = await loadInvoice(supabase, id);
  if (!updated) throw new Error("Could not load the invoice.");
  return updated;
}

const projectPaymentMethod: Record<InvoicePaymentMethod, string> = {
  bank_transfer: "bank_transfer",
  cash: "cash",
  card: "card",
  online: "other",
  other: "other",
};

/**
 * Invoice payments and project payments are tracked separately. Mirror every confirmed invoice
 * payment into the project payment log so the client portal summary stays correct and the delivery
 * workflow advances (advance paid, then requirements review). Admin-recorded only, never automatic.
 */
async function mirrorPaymentToProject(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  invoice: InvoiceRecord,
  amount: number,
  input: InvoicePaymentInput,
) {
  const projectId = invoice.projectId;
  if (!projectId) return;

  const [quote, { data: existingPayments, error: paymentsError }] = await Promise.all([
    loadAcceptedQuotation(supabase, projectId),
    supabase.from("payments").select("amount, status").eq("project_id", projectId),
  ]);
  if (paymentsError) throw new Error(paymentsError.message);

  const paidBefore = sumPaidAmount(
    (existingPayments ?? []).map((row) => ({ amount: row.amount as number | string, status: String(row.status) })),
  );
  const result = classifyProjectPayment({
    paidBefore,
    amount,
    advanceAmount: quote ? quote.advanceAmount : null,
    quotationTotal: quote ? quote.total : null,
  });

  const reference = input.paymentReference.trim();
  const note = `Invoice ${invoice.number}${reference ? ` - ref ${reference}` : ""}`.slice(0, 500);
  const { data: inserted, error } = await supabase
    .from("payments")
    .insert({
      reference: "",
      project_id: projectId,
      quotation_id: quote?.id ?? null,
      amount,
      currency: "LKR",
      payment_type: result.paymentType,
      payment_method: projectPaymentMethod[input.paymentMethod] ?? "other",
      payment_date: input.paymentDate,
      status: result.status,
      paid_at: `${input.paymentDate}T12:00:00+05:30`,
      note,
    })
    .select("id, reference")
    .single();
  if (error || !inserted) throw new Error(error?.message ?? "Could not record the project payment.");

  await logProjectActivity({
    projectId,
    actor: "admin",
    action: "payment.recorded",
    summary: `Recorded ${result.paymentType} payment ${inserted.reference} from invoice ${invoice.number}`,
    meta: { paymentId: inserted.id, invoiceId: invoice.id, amount, status: result.status },
  });

  if (result.completesAdvance || result.completesFinal) {
    const next = await syncProjectAfterPayment({
      projectId,
      paymentType: result.paymentType,
      paymentStatus: result.status,
    });
    if (next) {
      await logProjectActivity({
        projectId,
        actor: "system",
        action: "workflow.advanced",
        summary: `Project advanced to ${next} after ${result.paymentType} payment ${inserted.reference}`,
        meta: { paymentId: inserted.id, status: next },
      });
    }
  }

  const [{ notifyPaymentRecorded }, { formatLkr }] = await Promise.all([
    import("@/server/notifications/events"),
    import("@/lib/pricing/format"),
  ]);
  notifyPaymentRecorded({
    projectId,
    paymentId: inserted.id as string,
    reference: inserted.reference as string,
    amountLabel: formatLkr(amount),
    statusLabel: result.status === "paid" ? "PAID" : "PARTIAL",
  });
}

async function insertInvoicePayment(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  existing: InvoiceRecord,
  amount: number,
  input: InvoicePaymentInput,
) {
  const { error } = await supabase.from("invoice_payments").insert({
    invoice_id: existing.id,
    amount,
    payment_date: input.paymentDate,
    payment_method: input.paymentMethod as InvoicePaymentMethod,
    payment_reference: input.paymentReference.trim().slice(0, 120),
    notes: input.notes.trim().slice(0, 500),
  });
  if (error) throw new Error(error.message);
  const paid = Math.round((existing.amountPaid + amount) * 100) / 100;
  const status = resolveInvoiceStatus({
    stored: "issued",
    dueDate: existing.dueDate,
    total: existing.total,
    amountPaid: paid,
    paymentCount: existing.payments.length + 1,
  });
  await supabase.from("invoices").update({ status }).eq("id", existing.id);
  await writeEvent(supabase, existing.id, "payment", `Recorded a payment of Rs. ${amount.toLocaleString("en-LK")}.`, {
    amount,
    status,
  });
}

const invoiceMethodForProjectPayment: Record<string, InvoicePaymentMethod> = {
  bank_transfer: "bank_transfer",
  cash: "cash",
  card: "card",
};

/**
 * A payment recorded on the Payments page for a project that has exactly one open invoice is also
 * applied to that invoice (up to its balance), so the invoice never shows "Rs. 0 paid" while the
 * project shows the money received. Returns the invoice number when applied.
 */
export async function applyProjectPaymentToInvoice(input: {
  projectId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  paymentReference: string;
}): Promise<string | null> {
  const supabase = await adminClient();
  const { data, error } = await supabase
    .from("invoices")
    .select(selectInvoice)
    .eq("project_id", input.projectId)
    .in("status", ["issued", "partially_paid", "overdue"]);
  if (error) throw new Error(error.message);
  const open = (data ?? []).map((row) => mapInvoice(row as unknown as InvoiceRow)).filter((invoice) => invoice.balanceDue > 0);
  // Project payments bill the quotation, so a single open project invoice wins over custom extras.
  const projectOpen = open.filter((invoice) => invoice.invoiceType === "project");
  const candidates = projectOpen.length ? projectOpen : open;
  if (candidates.length !== 1) return null;
  const invoice = candidates[0]!;
  const amount = Math.min(Math.round(input.amount * 100) / 100, invoice.balanceDue);
  if (amount <= 0) return null;
  await insertInvoicePayment(supabase, invoice, amount, {
    amount,
    paymentDate: input.paymentDate || todayColombo(),
    paymentMethod: invoiceMethodForProjectPayment[input.paymentMethod] ?? "other",
    paymentReference: input.paymentReference,
    notes: "Recorded from the project Payments page.",
  });
  return invoice.number;
}

async function refreshInvoiceStatus(supabase: Awaited<ReturnType<typeof adminClient>>, invoiceId: string) {
  const { data } = await supabase.from("invoices").select("status").eq("id", invoiceId).maybeSingle();
  const stored = String(data?.status ?? "");
  if (!stored || stored === "draft" || stored === "cancelled") return;
  const invoice = await loadInvoice(supabase, invoiceId);
  if (!invoice) return;
  const status = resolveInvoiceStatus({
    stored: "issued",
    dueDate: invoice.dueDate,
    total: invoice.total,
    amountPaid: invoice.amountPaid,
    paymentCount: invoice.payments.length,
  });
  await supabase.from("invoices").update({ status }).eq("id", invoiceId);
}

/** Project payments that were created from, or applied to, this invoice are tagged "Invoice HC-INV-…" in their note. */
async function findLinkedProjectPayments(
  supabase: Awaited<ReturnType<typeof adminClient>>,
  projectId: string,
  invoiceNumber: string,
) {
  const { data, error } = await supabase
    .from("payments")
    .select("id, amount, payment_date, reference, note")
    .eq("project_id", projectId)
    .like("note", `%Invoice ${invoiceNumber}%`);
  if (error) throw new Error(error.message);
  return (data ?? []) as { id: string; amount: number | string; payment_date: string | null; reference: string; note: string }[];
}

function stripInvoiceTag(note: string, number: string) {
  return note
    .replace(`Applied to Invoice ${number}`, "")
    .replace(`Invoice ${number}`, "")
    .replace(/^\s*-\s*|\s*-\s*$/g, "")
    .replace(/\s+-\s+-\s+/g, " - ")
    .trim();
}

export async function deleteInvoice(id: string) {
  const existing = await getAdminInvoice(id);
  if (!existing) throw new Error("Invoice not found.");
  const supabase = await adminClient();
  let removedProjectPayments = 0;
  if (existing.projectId) {
    const linked = await findLinkedProjectPayments(supabase, existing.projectId, existing.number);
    const fromInvoice = linked.filter((row) => row.note.startsWith(`Invoice ${existing.number}`));
    if (fromInvoice.length) {
      const { error } = await supabase.from("payments").delete().in("id", fromInvoice.map((row) => row.id));
      if (error) throw new Error(error.message);
      removedProjectPayments = fromInvoice.length;
    }
    for (const row of linked.filter((item) => !item.note.startsWith(`Invoice ${existing.number}`))) {
      await supabase.from("payments").update({ note: stripInvoiceTag(row.note, existing.number) }).eq("id", row.id);
    }
  }
  const { error } = await supabase.from("invoices").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (existing.projectId) {
    await logProjectActivity({
      projectId: existing.projectId,
      actor: "admin",
      action: "invoice.deleted",
      summary: `Deleted invoice ${existing.number}${removedProjectPayments ? ` and ${removedProjectPayments} linked payment(s)` : ""}`,
      meta: { invoiceId: id, removedProjectPayments },
    });
  }
  return { removedProjectPayments };
}

export async function deleteInvoicePayment(invoiceId: string, paymentId: string) {
  const existing = await getAdminInvoice(invoiceId);
  if (!existing) throw new Error("Invoice not found.");
  const payment = existing.payments.find((item) => item.id === paymentId);
  if (!payment) throw new Error("Payment not found on this invoice.");
  const supabase = await adminClient();

  if (existing.projectId) {
    const linked = await findLinkedProjectPayments(supabase, existing.projectId, existing.number);
    const applied = linked.find((row) => payment.paymentReference && row.reference === payment.paymentReference);
    if (applied) {
      await supabase.from("payments").update({ note: stripInvoiceTag(applied.note, existing.number) }).eq("id", applied.id);
    } else {
      const match = linked.find(
        (row) =>
          row.note.startsWith(`Invoice ${existing.number}`) &&
          Math.abs(Number(row.amount) - payment.amount) < 0.005 &&
          (!row.payment_date || row.payment_date.slice(0, 10) === payment.paymentDate.slice(0, 10)),
      );
      if (match) {
        const { error } = await supabase.from("payments").delete().eq("id", match.id);
        if (error) throw new Error(error.message);
      }
    }
  }
  const { error } = await supabase.from("invoice_payments").delete().eq("id", paymentId).eq("invoice_id", invoiceId);
  if (error) throw new Error(error.message);
  await refreshInvoiceStatus(supabase, invoiceId);
  await writeEvent(supabase, invoiceId, "payment_deleted", `Deleted a payment of Rs. ${payment.amount.toLocaleString("en-LK")}.`, {
    amount: payment.amount,
  });
  if (existing.projectId) {
    await logProjectActivity({
      projectId: existing.projectId,
      actor: "admin",
      action: "payment.deleted",
      summary: `Deleted a Rs. ${payment.amount.toLocaleString("en-LK")} payment from invoice ${existing.number}`,
      meta: { invoiceId, amount: payment.amount },
    });
  }
  const updated = await loadInvoice(supabase, invoiceId);
  if (!updated) throw new Error("Could not load the invoice.");
  return updated;
}

/** When a project payment is deleted, take what was applied from it off every invoice it was applied to. */
export async function removeInvoicePaymentForProjectPayment(input: {
  note: string;
  amount: number;
  paymentDate: string | null;
  reference: string;
}) {
  const supabase = await adminClient();
  const touched = new Set<string>();

  const { data: applied, error } = await supabase
    .from("invoice_payments")
    .select("id, invoice_id")
    .eq("payment_reference", input.reference);
  if (error) throw new Error(error.message);
  for (const row of applied ?? []) {
    const { error: deleteError } = await supabase.from("invoice_payments").delete().eq("id", row.id);
    if (deleteError) throw new Error(deleteError.message);
    touched.add(String(row.invoice_id));
  }

  const number = input.note.startsWith("Invoice ") ? /^Invoice (HC-INV-\d{4}-\d{3,})/.exec(input.note)?.[1] : undefined;
  if (number && !touched.size) {
    const { data: invoice } = await supabase.from("invoices").select("id").eq("number", number).maybeSingle();
    if (invoice) {
      const { data: rows, error: rowsError } = await supabase
        .from("invoice_payments")
        .select("id, amount, payment_date")
        .eq("invoice_id", invoice.id as string);
      if (rowsError) throw new Error(rowsError.message);
      const match = (rows ?? []).find(
        (row) =>
          Math.abs(Number(row.amount) - input.amount) < 0.005 &&
          (!input.paymentDate || String(row.payment_date).slice(0, 10) === input.paymentDate.slice(0, 10)),
      );
      if (match) {
        const { error: deleteError } = await supabase.from("invoice_payments").delete().eq("id", match.id);
        if (deleteError) throw new Error(deleteError.message);
        touched.add(invoice.id as string);
      }
    }
  }

  for (const invoiceId of touched) {
    await refreshInvoiceStatus(supabase, invoiceId);
    await writeEvent(
      supabase,
      invoiceId,
      "payment_deleted",
      `A project payment of Rs. ${input.amount.toLocaleString("en-LK")} was deleted and removed from this invoice.`,
      { amount: input.amount },
    );
  }
}

export async function recordInvoicePayment(id: string, input: InvoicePaymentInput) {
  const existing = await getAdminInvoice(id);
  if (!existing) throw new Error("Invoice not found.");
  if (existing.status === "draft") throw new Error("Issue the invoice before recording a payment.");
  if (existing.status === "cancelled") throw new Error("Cancelled invoices cannot take payments.");
  if (existing.status === "paid") throw new Error("This invoice is already paid.");
  const amount = Math.round((Number(input.amount) || 0) * 100) / 100;
  if (amount <= 0) throw new Error("Enter a payment amount greater than zero.");
  if (amount > existing.balanceDue) throw new Error("Payment cannot be more than the balance due.");
  if (!input.paymentDate) throw new Error("Enter the payment date.");
  if (!isInvoicePaymentMethod(input.paymentMethod)) throw new Error("Choose a payment method.");
  const supabase = await adminClient();
  await insertInvoicePayment(supabase, existing, amount, input);
  if (existing.projectId) {
    try {
      await mirrorPaymentToProject(supabase, existing, amount, input);
    } catch (mirrorError) {
      await writeEvent(
        supabase,
        id,
        "project_sync_failed",
        "The payment was saved but could not be added to the project payments.",
        { error: mirrorError instanceof Error ? mirrorError.message : String(mirrorError) },
      );
    }
  }
  const updated = await loadInvoice(supabase, id);
  if (!updated) throw new Error("Could not load the invoice.");
  return updated;
}

async function portalScope(projectId: string) {
  const supabase = createServiceClient();
  const { data: project, error } = await supabase
    .from("client_projects")
    .select("id, client_id")
    .eq("id", projectId)
    .maybeSingle();
  if (error || !project) throw new Error("This project could not be found.");
  return { supabase, clientId: (project.client_id as string | null) ?? null };
}

function visibleToPortal(invoice: InvoiceRecord, projectId: string, clientId: string | null) {
  if (invoice.status === "draft" || invoice.status === "cancelled") return false;
  if (invoice.projectId === projectId) return true;
  return !invoice.projectId && Boolean(clientId) && invoice.clientId === clientId;
}

export async function listPortalInvoices(projectId: string) {
  const { supabase, clientId } = await portalScope(projectId);
  const projectQuery = supabase
    .from("invoices")
    .select(selectInvoice)
    .eq("project_id", projectId)
    .order("invoice_date", { ascending: false });
  const clientQuery = clientId
    ? supabase
        .from("invoices")
        .select(selectInvoice)
        .is("project_id", null)
        .eq("client_id", clientId)
        .order("invoice_date", { ascending: false })
    : Promise.resolve({ data: [], error: null });
  const [projectResult, clientResult] = await Promise.all([projectQuery, clientQuery]);
  if (projectResult.error) throw new Error(projectResult.error.message);
  if (clientResult.error) throw new Error(clientResult.error.message);
  const rows = [...(projectResult.data ?? []), ...(clientResult.data ?? [])] as unknown as InvoiceRow[];
  const seen = new Set<string>();
  return rows
    .map(mapInvoice)
    .filter((invoice) => {
      if (seen.has(invoice.id) || !visibleToPortal(invoice, projectId, clientId)) return false;
      seen.add(invoice.id);
      return true;
    })
    .sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate) || b.number.localeCompare(a.number));
}

export async function getPortalInvoice(projectId: string, invoiceId: string) {
  const { supabase, clientId } = await portalScope(projectId);
  const invoice = await loadInvoice(supabase, invoiceId);
  if (!invoice || !visibleToPortal(invoice, projectId, clientId)) return null;
  return invoice;
}
