import { onboardingQuestions } from "@/lib/onboarding/catalog";
import { isFileAnswerList } from "@/lib/onboarding/engine";
import type { Answers, AnswerValue, FileAnswer } from "@/lib/onboarding/types";
import { evaluateEstimate } from "@/lib/pricing/engine";
import type { ProjectEstimate } from "@/lib/pricing/types";
import { portalJourneyStages } from "@/lib/portal/journey";
import {
  adminAssignableStatuses,
  isManagedProjectStatus,
  managedProjectStatusLabels,
  milestoneTitleForStatus,
  suggestedProgressForStatus,
} from "@/lib/projects/statuses";
import { syncProjectMilestones } from "@/server/projects/workflow";
import type {
  AdminActivityRow,
  AdminAnswerRow,
  AdminFileRow,
  AdminMessageRow,
  AdminMilestoneRow,
  AdminPaymentRow,
  AdminProjectDetail,
  AdminProjectListItem,
  AdminProjectUpdateInput,
  ProjectPaymentSummaryStatus,
} from "@/lib/projects/types";
import {
  computeQuotationTotals,
  isQuotationStatus,
  quotationStatusLabels,
  type QuotationItemInput,
  type QuotationRecord,
  type QuotationStatus,
} from "@/lib/quotations/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { listActivePricingRules } from "@/server/pricing/rules";
import { logProjectActivity } from "@/server/projects/activity";

type ClientJoin = { id?: string; name?: string; email?: string; phone?: string; business?: string } | null;

type ListRow = {
  id: string;
  reference: string;
  project_name: string;
  project_type: string | null;
  status: string;
  progress: number;
  current_milestone: string | null;
  estimated_price: number | string | null;
  created_at: string;
  clients: ClientJoin | ClientJoin[];
  quotations?: { status?: string; updated_at?: string }[] | null;
  payments?: { status?: string }[] | null;
};

function firstClient(value: ClientJoin | ClientJoin[]): ClientJoin {
  return Array.isArray(value) ? value[0] ?? null : value;
}

function moneyNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function summarizePayments(rows: { status?: string }[] | null | undefined): ProjectPaymentSummaryStatus {
  const list = rows ?? [];
  if (!list.length) return "none";
  const statuses = list.map((row) => {
    const status = row.status ?? "pending";
    return status === "unpaid" ? "pending" : status;
  });
  if (statuses.every((status) => status === "paid")) return "paid";
  if (statuses.every((status) => status === "refunded")) return "refunded";
  if (statuses.some((status) => status === "paid" || status === "partial")) return "partial";
  return "pending";
}

function latestQuotationStatus(rows: { status?: string; updated_at?: string }[] | null | undefined): string {
  const list = [...(rows ?? [])].filter((row) => row.status && row.status !== "draft");
  if (!list.length) return "—";
  list.sort((a, b) => String(b.updated_at ?? "").localeCompare(String(a.updated_at ?? "")));
  const status = list[0]?.status ?? "";
  return isQuotationStatus(status) ? quotationStatusLabels[status] : status.toUpperCase();
}

function parseStoredAnswer(key: string, raw: string): AnswerValue {
  const question = onboardingQuestions.find((item) => item.key === key);
  if (!question) return raw;
  if (question.type === "multi" || question.type === "files") {
    try {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as AnswerValue;
    } catch {
      return raw;
    }
  }
  return raw;
}

function formatAnswerDisplay(key: string, value: AnswerValue | undefined): string {
  const question = onboardingQuestions.find((item) => item.key === key);
  if (value == null) return "—";
  if (isFileAnswerList(value)) {
    return value.length ? value.map((file) => file.name).join(", ") : "—";
  }
  if (Array.isArray(value)) {
    if (!value.length) return "—";
    return value
      .map((item) => {
        const option = question?.options?.find((entry) => entry.value === item);
        return option?.label ?? String(item);
      })
      .join(", ");
  }
  if (typeof value === "string") {
    const option = question?.options?.find((entry) => entry.value === value);
    return (option?.label ?? value).trim() || "—";
  }
  return String(value);
}

function mapListItem(row: ListRow): AdminProjectListItem {
  const client = firstClient(row.clients);
  const status = row.status;
  return {
    id: row.id,
    reference: row.reference,
    projectName: row.project_name,
    projectType: row.project_type ?? "",
    clientName: client?.name ?? "—",
    clientBusiness: client?.business ?? "",
    estimatedPrice: moneyNumber(row.estimated_price),
    quotationStatus: latestQuotationStatus(row.quotations),
    paymentStatus: summarizePayments(row.payments),
    status,
    statusLabel: isManagedProjectStatus(status) ? managedProjectStatusLabels[status] : status.toUpperCase(),
    currentMilestone: (row.current_milestone ?? "").trim() || "—",
    progress: row.progress ?? 0,
    createdAt: row.created_at,
  };
}

export async function listAdminClientProjects(): Promise<AdminProjectListItem[]> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("client_projects")
    .select(
      `
      id, reference, project_name, project_type, status, progress, current_milestone, estimated_price, created_at,
      clients ( id, name, email, phone, business ),
      quotations ( status, updated_at ),
      payments ( status )
    `,
    )
    .neq("status", "onboarding")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data as unknown as ListRow[] | null) ?? []).map(mapListItem);
}

async function loadAnswers(projectId: string): Promise<{ answers: Answers; rows: AdminAnswerRow[] }> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("project_answers")
    .select("value_text, questions ( key, label )")
    .eq("project_id", projectId);
  if (error) throw new Error(error.message);

  const answers: Answers = {};
  const rows: AdminAnswerRow[] = [];

  for (const row of data ?? []) {
    const joined = row.questions as { key?: string; label?: string } | { key?: string; label?: string }[] | null;
    const meta = Array.isArray(joined) ? joined[0] : joined;
    const key = meta?.key;
    if (!key) continue;
    const raw = String(row.value_text ?? "");
    const parsed = parseStoredAnswer(key, raw);
    answers[key] = parsed;
    const catalog = onboardingQuestions.find((item) => item.key === key);
    rows.push({
      key,
      label: catalog?.label ?? meta?.label ?? key,
      step: catalog?.step ?? 0,
      display: formatAnswerDisplay(key, parsed),
    });
  }

  rows.sort((a, b) => a.step - b.step || a.label.localeCompare(b.label));
  return { answers, rows };
}

function mapQuoteRow(row: Record<string, unknown>): QuotationRecord {
  const items = [...((row.quotation_items as { label: string; quantity: number | string; unit_amount: number | string; sort_order: number }[] | null) ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(
      (item): QuotationItemInput => ({
        label: item.label,
        quantity: Number(item.quantity),
        unitAmount: Number(item.unit_amount),
        sortOrder: item.sort_order,
      }),
    );
  const discountAmount = Number(row.discount_amount ?? 0);
  const advancePercent = Number(row.advance_percent ?? 50);
  const totals = computeQuotationTotals(items, discountAmount, advancePercent);
  const status = String(row.status ?? "draft");
  return {
    id: String(row.id),
    number: String(row.number),
    projectId: String(row.project_id),
    clientId: String(row.client_id),
    version: Number(row.version),
    status: (isQuotationStatus(status) ? status : "draft") as QuotationStatus,
    currency: "LKR",
    issuedOn: String(row.issued_on ?? ""),
    overview: String(row.overview ?? ""),
    scopeOfWork: String(row.scope_of_work ?? ""),
    pagesText: String(row.pages_text ?? ""),
    featuresText: String(row.features_text ?? ""),
    discountAmount: totals.discount,
    discountLabel: String(row.discount_label ?? ""),
    advancePercent,
    balancePercent: Number(row.balance_percent ?? 50),
    timeline: String(row.timeline ?? ""),
    revisionPolicy: String(row.revision_policy ?? ""),
    clientResponsibilities: String(row.client_responsibilities ?? ""),
    exclusions: String(row.exclusions ?? ""),
    terms: String(row.terms ?? ""),
    paymentTerms: String(row.payment_terms ?? ""),
    clientNote: String(row.client_note ?? ""),
    internalNote: String(row.internal_note ?? ""),
    validUntil: (row.valid_until as string | null) ?? null,
    items,
    subtotal: totals.subtotal,
    total: totals.total,
    advanceAmount: totals.advanceAmount,
    balanceAmount: totals.balanceAmount,
    viewedAt: (row.viewed_at as string | null) ?? null,
    acceptedAt: (row.accepted_at as string | null) ?? null,
    rejectedAt: (row.rejected_at as string | null) ?? null,
    changeRequestedAt: (row.change_requested_at as string | null) ?? null,
    changeRequestMessage: String(row.change_request_message ?? ""),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function syncMilestonesForProject(
  projectId: string,
  status: string,
  progress: number,
  currentMilestone: string,
) {
  return syncProjectMilestones(projectId, status, progress, currentMilestone);
}

export async function getAdminClientProject(id: string): Promise<AdminProjectDetail | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("client_projects")
    .select(
      `
      id, reference, project_name, project_type, requirements, status, progress, current_milestone,
      estimated_price, currency, phone, email, created_at, updated_at, submitted_at, client_id,
      clients ( id, name, email, phone, business )
    `,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const { answers, rows: answerRows } = await loadAnswers(id);
  const rules = await listActivePricingRules();
  const pricing: ProjectEstimate = evaluateEstimate(rules, answers);

  const [quotesRes, paymentsRes, filesRes, messagesRes, milestonesRes, activityRes] = await Promise.all([
    supabase
      .from("quotations")
      .select(
        `id, number, project_id, client_id, version, status, currency, valid_until, client_note, internal_note,
         issued_on, overview, scope_of_work, pages_text, features_text, discount_amount, discount_label,
         advance_percent, balance_percent, timeline, revision_policy, client_responsibilities, exclusions,
         terms, payment_terms, viewed_at, accepted_at, rejected_at, change_requested_at, change_request_message,
         created_at, updated_at, quotation_items ( label, quantity, unit_amount, sort_order )`,
      )
      .eq("project_id", id)
      .order("version", { ascending: false }),
    supabase
      .from("payments")
      .select("id, reference, amount, status, payment_type, payment_method, payment_date, paid_at, note, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("project_files")
      .select("id, name, category, mime_type, size_bytes, uploaded_by, visibility, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("id, author_role, sender_name, kind, body, read_at, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: true }),
    supabase
      .from("project_milestones")
      .select("id, title, description, status, due_on, sort_order")
      .eq("project_id", id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("project_activity")
      .select("id, actor, action, summary, meta, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (quotesRes.error) throw new Error(quotesRes.error.message);
  if (paymentsRes.error) throw new Error(paymentsRes.error.message);
  if (filesRes.error) throw new Error(filesRes.error.message);
  if (messagesRes.error) throw new Error(messagesRes.error.message);
  if (milestonesRes.error) throw new Error(milestonesRes.error.message);
  if (activityRes.error) throw new Error(activityRes.error.message);

  const payments: AdminPaymentRow[] = (paymentsRes.data ?? []).map((row) => ({
    id: row.id as string,
    reference: row.reference as string,
    amount: Number(row.amount),
    status: String(row.status) === "unpaid" ? "pending" : String(row.status),
    paymentType: String(row.payment_type ?? "other"),
    paymentMethod: String(row.payment_method ?? "other"),
    paymentDate: (row.payment_date as string | null) ?? null,
    paidAt: (row.paid_at as string | null) ?? null,
    note: String(row.note ?? ""),
    createdAt: row.created_at as string,
  }));

  const files: AdminFileRow[] = (filesRes.data ?? []).map((row) => ({
    id: row.id as string,
    name: row.name as string,
    category: String(row.category ?? "documents"),
    mimeType: String(row.mime_type ?? ""),
    sizeBytes: Number(row.size_bytes ?? 0),
    uploadedBy: String(row.uploaded_by),
    visibility: String(row.visibility),
    createdAt: row.created_at as string,
  }));

  const messages: AdminMessageRow[] = (messagesRes.data ?? []).map((row) => ({
    id: row.id as string,
    authorRole: String(row.author_role),
    senderName: String(row.sender_name ?? ""),
    kind: String(row.kind ?? "general"),
    body: String(row.body),
    readAt: (row.read_at as string | null) ?? null,
    createdAt: row.created_at as string,
  }));

  const milestones: AdminMilestoneRow[] = (milestonesRes.data ?? []).map((row) => ({
    id: row.id as string,
    title: String(row.title),
    description: String(row.description ?? ""),
    status: String(row.status),
    dueOn: (row.due_on as string | null) ?? null,
    sortOrder: Number(row.sort_order ?? 0),
  }));

  const activity: AdminActivityRow[] = (activityRes.data ?? []).map((row) => ({
    id: row.id as string,
    actor: row.actor as AdminActivityRow["actor"],
    action: String(row.action),
    summary: String(row.summary),
    meta: (row.meta as Record<string, unknown>) ?? {},
    createdAt: row.created_at as string,
  }));

  const client = firstClient(data.clients as ClientJoin | ClientJoin[]);
  const status = String(data.status);

  return {
    id: data.id as string,
    reference: data.reference as string,
    projectName: data.project_name as string,
    projectType: String(data.project_type ?? ""),
    requirements: String(data.requirements ?? ""),
    status,
    statusLabel: isManagedProjectStatus(status) ? managedProjectStatusLabels[status] : status.toUpperCase(),
    progress: Number(data.progress ?? 0),
    currentMilestone: String(data.current_milestone ?? ""),
    estimatedPrice: moneyNumber(data.estimated_price as number | string | null),
    currency: "LKR",
    phone: String(data.phone ?? ""),
    email: String(data.email ?? ""),
    createdAt: data.created_at as string,
    updatedAt: data.updated_at as string,
    submittedAt: (data.submitted_at as string | null) ?? null,
    client: client
      ? {
          id: String(client.id ?? data.client_id),
          name: String(client.name ?? ""),
          email: String(client.email ?? ""),
          phone: String(client.phone ?? ""),
          business: String(client.business ?? ""),
        }
      : null,
    answers: answerRows,
    pricing,
    quotations: ((quotesRes.data as unknown as Record<string, unknown>[] | null) ?? []).map(mapQuoteRow),
    payments,
    paymentStatus: summarizePayments(payments),
    files,
    messages,
    milestones,
    activity,
    assignableStatuses: [...adminAssignableStatuses],
    journeyTitles: portalJourneyStages.map((stage) => stage.title),
  };
}

export async function updateAdminClientProject(id: string, input: AdminProjectUpdateInput): Promise<AdminProjectDetail> {
  const existing = await getAdminClientProject(id);
  if (!existing) throw new Error("Project not found.");

  const patch: Record<string, unknown> = {};
  const changes: string[] = [];

  let nextStatus = existing.status;
  let nextProgress = existing.progress;
  let nextMilestone = existing.currentMilestone;

  if (input.status !== undefined) {
    if (!isManagedProjectStatus(input.status) || input.status === "onboarding") {
      throw new Error("Invalid project status.");
    }
    if (input.status !== existing.status) {
      nextStatus = input.status;
      patch.status = input.status;
      changes.push(`status → ${managedProjectStatusLabels[input.status]}`);
    }
  }

  if (typeof input.progress === "number") {
    const progress = Math.round(Math.max(0, Math.min(100, input.progress)));
    if (progress !== existing.progress) {
      nextProgress = progress;
      patch.progress = progress;
      changes.push(`progress → ${progress}%`);
    }
  } else if (input.applySuggestedProgress && isManagedProjectStatus(nextStatus)) {
    const suggested = suggestedProgressForStatus(nextStatus);
    if (suggested !== existing.progress) {
      nextProgress = suggested;
      patch.progress = suggested;
      changes.push(`progress → ${suggested}%`);
    }
  }

  if (input.currentMilestone !== undefined) {
    const title = input.currentMilestone.trim();
    if (title && !portalJourneyStages.some((stage) => stage.title === title)) {
      throw new Error("Unknown milestone.");
    }
    if (title !== existing.currentMilestone) {
      nextMilestone = title;
      patch.current_milestone = title;
      changes.push(`milestone → ${title || "—"}`);
    }
  } else if (
    (patch.status || input.applySuggestedProgress) &&
    isManagedProjectStatus(nextStatus)
  ) {
    const suggested = milestoneTitleForStatus(nextStatus);
    if (suggested !== existing.currentMilestone) {
      nextMilestone = suggested;
      patch.current_milestone = suggested;
      changes.push(`milestone → ${suggested}`);
    }
  }

  if (!Object.keys(patch).length) {
    return existing;
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("client_projects").update(patch).eq("id", id);
  if (error) throw new Error(error.message);

  const syncedMilestone = await syncMilestonesForProject(id, nextStatus, nextProgress, nextMilestone);
  if (syncedMilestone && syncedMilestone !== nextMilestone) {
    await supabase.from("client_projects").update({ current_milestone: syncedMilestone }).eq("id", id);
  }

  await logProjectActivity({
    projectId: id,
    actor: "admin",
    action: "project.updated",
    summary: `Updated project: ${changes.join(", ")}`,
    meta: { changes: patch },
  });

  if (patch.status && isManagedProjectStatus(nextStatus)) {
    const { notifyProjectStatusChanged } = await import("@/server/notifications/events");
    notifyProjectStatusChanged({
      projectId: id,
      statusLabel: managedProjectStatusLabels[nextStatus],
      summary: changes.join(", "),
    });
  }

  const fresh = await getAdminClientProject(id);
  if (!fresh) throw new Error("Could not reload project.");
  return fresh;
}
