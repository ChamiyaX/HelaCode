import {
  currentJourneyTitle,
  journeyIndexFromProject,
  portalJourneyStages,
  resolveJourney,
  type JourneyStep,
} from "@/lib/portal/journey";
import { buildPaymentSummary, normalizePaymentStatus, resolveProjectCost } from "@/lib/payments/summary";
import {
  paymentMethodLabels,
  paymentStatusLabels,
  paymentTypeLabels,
  type ProjectPaymentSummary,
} from "@/lib/payments/types";
import { formatLkr } from "@/lib/pricing/format";
import { computeQuotationTotals } from "@/lib/quotations/types";
import {
  portalFileColumns,
  portalPaymentColumns,
  portalQuotationColumns,
} from "@/platform/schema";
import { createServiceClient } from "@/lib/supabase/service";
import type { PortalProjectView } from "@/server/portal/project";

export type PortalQuotationView = {
  id: string;
  number: string;
  version: number;
  /** Display label (SENT, ACCEPTED, …). */
  status: string;
  /** Raw quotation status for workflow / actions. */
  statusKey: string;
  validUntil: string | null;
  clientNote: string;
  total: string;
  lines: { label: string; quantity: number; amount: string }[];
  totalAmount: number;
};

export type PortalPaymentView = {
  reference: string;
  amount: string;
  status: string;
  paymentType: string;
  paymentMethod: string;
  paymentDate: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type PortalFileView = {
  id: string;
  name: string;
  mimeType: string;
  sizeLabel: string;
  uploadedBy: string;
  createdAt: string;
};

export type PortalMessageView = {
  id: string;
  from: "HelaCode" | "You";
  body: string;
  createdAt: string;
};

export type PortalDashboard = {
  project: PortalProjectView;
  displayStatus: string;
  displayProgress: number;
  journey: JourneyStep[];
  estimateLabel: string;
  quotations: PortalQuotationView[];
  payments: PortalPaymentView[];
  paymentSummary: ProjectPaymentSummary;
  files: PortalFileView[];
  messages: PortalMessageView[];
  unreadFromStudio: number;
};

function money(amount: number | string | null | undefined) {
  if (amount === null || amount === undefined || amount === "") return "Custom quote";
  const value = Number(amount);
  if (!Number.isFinite(value)) return "Custom quote";
  return formatLkr(value);
}

function paymentStatusLabel(status: string) {
  const normalized = normalizePaymentStatus(status);
  if (normalized in paymentStatusLabels) {
    return paymentStatusLabels[normalized as keyof typeof paymentStatusLabels];
  }
  return "PENDING";
}

function quotationStatusLabel(status: string) {
  switch (status) {
    case "sent":
      return "SENT";
    case "viewed":
      return "VIEWED";
    case "accepted":
      return "ACCEPTED";
    case "change_requested":
      return "CHANGE_REQUESTED";
    case "rejected":
      return "REJECTED";
    case "expired":
      return "EXPIRED";
    default:
      return status.toUpperCase();
  }
}

function formatBytes(size: number) {
  if (!Number.isFinite(size) || size <= 0) return "—";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

async function ensureJourneyMilestones(
  projectId: string,
  status: string,
  progress: number,
  currentMilestone?: string,
) {
  const supabase = createServiceClient();
  const { data: existing } = await supabase
    .from("project_milestones")
    .select("id, title, status, sort_order")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  const expectedTitles = portalJourneyStages.map((stage) => stage.title.toLowerCase());
  const existingSorted = [...(existing ?? [])].sort(
    (a, b) => Number(a.sort_order) - Number(b.sort_order),
  );
  const titlesMatch =
    existingSorted.length >= portalJourneyStages.length &&
    expectedTitles.every(
      (title, index) => String(existingSorted[index]?.title ?? "").trim().toLowerCase() === title,
    );

  if (titlesMatch) {
    return existingSorted.slice(0, portalJourneyStages.length).map((row) => ({
      title: row.title as string,
      status: row.status as string,
      sortOrder: row.sort_order as number,
    }));
  }

  const { syncProjectMilestones } = await import("@/server/projects/workflow");
  const active = await syncProjectMilestones(
    projectId,
    status,
    progress,
    currentMilestone ?? "",
    { useServiceRole: true },
  );

  const { data: refreshed } = await supabase
    .from("project_milestones")
    .select("id, title, status, sort_order")
    .eq("project_id", projectId)
    .order("sort_order", { ascending: true });

  if (active && currentMilestone?.trim() !== active) {
    await supabase.from("client_projects").update({ current_milestone: active }).eq("id", projectId);
  }

  return (refreshed ?? []).map((row) => ({
    title: row.title as string,
    status: row.status as string,
    sortOrder: row.sort_order as number,
  }));
}

export async function loadPortalDashboard(
  projectId: string,
  project: PortalProjectView,
): Promise<PortalDashboard> {
  const supabase = createServiceClient();
  const milestones = await ensureJourneyMilestones(
    projectId,
    project.statusKey,
    project.progress,
    project.currentMilestone,
  );
  const journey = resolveJourney({
    status: project.statusKey,
    progress: project.progress,
    milestones,
    currentMilestone: project.currentMilestone,
  });

  const quoteSelect = `${portalQuotationColumns.join(", ")}, quotation_items ( label, quantity, unit_amount, sort_order )`;
  const [quotesRes, paymentsRes, filesRes, messagesRes] = await Promise.all([
    supabase
      .from("quotations")
      .select(quoteSelect)
      .eq("project_id", projectId)
      .neq("status", "draft")
      .order("version", { ascending: false }),
    supabase
      .from("payments")
      .select(portalPaymentColumns.join(", "))
      .eq("project_id", projectId)
      .order("created_at", { ascending: false }),
    supabase
      .from("project_files")
      .select(portalFileColumns.join(", "))
      .eq("project_id", projectId)
      .eq("visibility", "client")
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("id, author_role, body, created_at, read_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: true })
      .limit(50),
  ]);

  type QuoteRow = {
    id: string;
    number: string;
    version: number;
    status: string;
    valid_until: string | null;
    client_note: string;
    discount_amount?: number | string;
    advance_percent?: number | string;
    quotation_items?: { label: string; quantity?: number; unit_amount?: number; sort_order?: number }[] | null;
  };
  type PaymentRow = {
    reference: string;
    amount: number | string;
    status: string;
    payment_type?: string;
    payment_method?: string;
    payment_date?: string | null;
    paid_at: string | null;
    created_at: string;
  };
  type FileRow = {
    id: string;
    name: string;
    mime_type: string | null;
    size_bytes: number | null;
    uploaded_by: string;
    created_at: string;
  };
  type MessageRow = {
    id: string;
    author_role: string;
    body: string;
    created_at: string;
    read_at?: string | null;
  };

  const quoteRows = (quotesRes.data as QuoteRow[] | null) ?? [];
  const quotations: PortalQuotationView[] = quoteRows.map((row) => {
    const items = Array.isArray(row.quotation_items) ? row.quotation_items : [];
    const sorted = [...items].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
    const mapped = sorted.map((item) => ({
      label: item.label,
      quantity: Number(item.quantity ?? 1),
      unitAmount: Number(item.unit_amount ?? 0),
    }));
    const totals = computeQuotationTotals(mapped, Number(row.discount_amount ?? 0), Number(row.advance_percent ?? 50));
    return {
      id: row.id,
      number: row.number,
      version: row.version,
      status: quotationStatusLabel(row.status),
      statusKey: row.status,
      validUntil: row.valid_until ?? null,
      clientNote: row.client_note || "",
      total: money(totals.total),
      totalAmount: totals.total,
      lines: mapped.map((item) => ({
        label: item.label,
        quantity: item.quantity,
        amount: money(item.quantity * item.unitAmount),
      })),
    };
  });

  const paymentRows = (paymentsRes.data as PaymentRow[] | null) ?? [];
  const payments: PortalPaymentView[] = paymentRows.map((row) => {
    const type = row.payment_type && row.payment_type in paymentTypeLabels
      ? paymentTypeLabels[row.payment_type as keyof typeof paymentTypeLabels]
      : "Other";
    const method = row.payment_method && row.payment_method in paymentMethodLabels
      ? paymentMethodLabels[row.payment_method as keyof typeof paymentMethodLabels]
      : "Other";
    return {
      reference: row.reference,
      amount: money(row.amount),
      status: paymentStatusLabel(row.status),
      paymentType: type,
      paymentMethod: method,
      paymentDate: row.payment_date ?? null,
      paidAt: row.paid_at ?? null,
      createdAt: row.created_at,
    };
  });

  const acceptedQuote = quoteRows.find((row) => row.status === "accepted");
  let acceptedTotal: number | null = null;
  if (acceptedQuote) {
    const items = [...(acceptedQuote.quotation_items ?? [])].map((item) => ({
      label: item.label,
      quantity: Number(item.quantity ?? 1),
      unitAmount: Number(item.unit_amount ?? 0),
    }));
    acceptedTotal = computeQuotationTotals(
      items,
      Number(acceptedQuote.discount_amount ?? 0),
      Number(acceptedQuote.advance_percent ?? 50),
    ).total;
  }

  const paymentSummary = buildPaymentSummary({
    projectCost: resolveProjectCost({
      estimatedPrice: project.estimatedPriceAmount,
      acceptedQuotationTotal: acceptedTotal,
    }),
    payments: paymentRows.map((row) => ({
      amount: row.amount,
      status: normalizePaymentStatus(row.status),
    })),
  });

  const files: PortalFileView[] = ((filesRes.data as FileRow[] | null) ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    mimeType: row.mime_type || "",
    sizeLabel: formatBytes(Number(row.size_bytes ?? 0)),
    uploadedBy: row.uploaded_by === "client" ? "You" : "HelaCode",
    createdAt: row.created_at,
  }));

  const messageRows = (messagesRes.data as MessageRow[] | null) ?? [];
  const messages: PortalMessageView[] = messageRows.map((row) => ({
    id: row.id,
    from: row.author_role === "client" ? ("You" as const) : ("HelaCode" as const),
    body: row.body,
    createdAt: row.created_at,
  }));
  const unreadFromStudio = messageRows.filter(
    (row) => row.author_role === "admin" && !row.read_at,
  ).length;

  const displayStatus = currentJourneyTitle(journey);
  const displayProgress = Math.max(0, Math.min(100, project.progress));

  return {
    project,
    displayStatus,
    displayProgress,
    journey,
    estimateLabel: project.estimatedPrice,
    quotations,
    payments,
    paymentSummary,
    files,
    messages,
    unreadFromStudio,
  };
}
