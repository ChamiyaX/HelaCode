import { defaultQuotationContent } from "@/lib/quotations/defaults";
import {
  computeQuotationTotals,
  isQuotationStatus,
  type QuotationContent,
  type QuotationItemInput,
  type QuotationRecord,
  type QuotationStatus,
} from "@/lib/quotations/types";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { logProjectActivity } from "@/server/projects/activity";

type ItemRow = {
  label: string;
  quantity: number | string;
  unit_amount: number | string;
  sort_order: number;
};

type QuoteRow = {
  id: string;
  number: string;
  project_id: string;
  client_id: string;
  version: number;
  status: string;
  currency: string;
  valid_until: string | null;
  client_note: string;
  internal_note?: string;
  issued_on: string;
  overview: string;
  scope_of_work: string;
  pages_text: string;
  features_text: string;
  discount_amount: number | string;
  discount_label: string;
  advance_percent: number | string;
  balance_percent: number | string;
  timeline: string;
  revision_policy: string;
  client_responsibilities: string;
  exclusions: string;
  terms: string;
  payment_terms: string;
  viewed_at: string | null;
  accepted_at: string | null;
  rejected_at: string | null;
  change_requested_at: string | null;
  change_request_message: string;
  created_at: string;
  updated_at: string;
  quotation_items?: ItemRow[] | null;
  client_projects?: { reference?: string; project_name?: string; estimated_price?: number | string | null } | null;
  clients?: { name?: string; email?: string; phone?: string; business?: string } | null;
};

function mapItems(rows: ItemRow[] | null | undefined): QuotationItemInput[] {
  return [...(rows ?? [])]
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((row) => ({
      label: row.label,
      quantity: Number(row.quantity),
      unitAmount: Number(row.unit_amount),
      sortOrder: row.sort_order,
    }));
}

function mapQuote(row: QuoteRow, options: { includeInternal?: boolean } = {}): QuotationRecord {
  const items = mapItems(row.quotation_items);
  const discountAmount = Number(row.discount_amount ?? 0);
  const advancePercent = Number(row.advance_percent ?? 50);
  const totals = computeQuotationTotals(items, discountAmount, advancePercent);
  const project = row.client_projects;
  const client = row.clients;

  return {
    id: row.id,
    number: row.number,
    projectId: row.project_id,
    clientId: row.client_id,
    version: row.version,
    status: (isQuotationStatus(row.status) ? row.status : "draft") as QuotationStatus,
    currency: "LKR",
    issuedOn: row.issued_on,
    overview: row.overview ?? "",
    scopeOfWork: row.scope_of_work ?? "",
    pagesText: row.pages_text ?? "",
    featuresText: row.features_text ?? "",
    discountAmount: totals.discount,
    discountLabel: row.discount_label ?? "",
    advancePercent,
    balancePercent: Number(row.balance_percent ?? 50),
    timeline: row.timeline ?? "",
    revisionPolicy: row.revision_policy ?? "",
    clientResponsibilities: row.client_responsibilities ?? "",
    exclusions: row.exclusions ?? "",
    terms: row.terms ?? "",
    paymentTerms: row.payment_terms ?? "",
    clientNote: row.client_note ?? "",
    internalNote: options.includeInternal ? row.internal_note ?? "" : "",
    validUntil: row.valid_until,
    items,
    subtotal: totals.subtotal,
    total: totals.total,
    advanceAmount: totals.advanceAmount,
    balanceAmount: totals.balanceAmount,
    viewedAt: row.viewed_at,
    acceptedAt: row.accepted_at,
    rejectedAt: row.rejected_at,
    changeRequestedAt: row.change_requested_at,
    changeRequestMessage: row.change_request_message ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    projectReference: project?.reference,
    projectName: project?.project_name,
    clientName: client?.name,
    clientEmail: client?.email,
    clientPhone: client?.phone,
    clientBusiness: client?.business,
  };
}

const selectAdmin = `
  *,
  quotation_items ( label, quantity, unit_amount, sort_order ),
  client_projects ( reference, project_name, estimated_price ),
  clients ( name, email, phone, business )
`;

const selectPortal = `
  id, number, project_id, client_id, version, status, currency, valid_until, client_note,
  issued_on, overview, scope_of_work, pages_text, features_text, discount_amount, discount_label,
  advance_percent, balance_percent, timeline, revision_policy, client_responsibilities, exclusions,
  terms, payment_terms, viewed_at, accepted_at, rejected_at, change_requested_at, change_request_message,
  created_at, updated_at,
  quotation_items ( label, quantity, unit_amount, sort_order ),
  client_projects ( reference, project_name ),
  clients ( name, email, phone, business )
`;

function contentToRow(content: QuotationContent) {
  return {
    issued_on: content.issuedOn,
    overview: content.overview,
    scope_of_work: content.scopeOfWork,
    pages_text: content.pagesText,
    features_text: content.featuresText,
    discount_amount: content.discountAmount,
    discount_label: content.discountLabel,
    advance_percent: content.advancePercent,
    balance_percent: content.balancePercent,
    timeline: content.timeline,
    revision_policy: content.revisionPolicy,
    client_responsibilities: content.clientResponsibilities,
    exclusions: content.exclusions,
    terms: content.terms,
    payment_terms: content.paymentTerms,
    client_note: content.clientNote,
    internal_note: content.internalNote,
    valid_until: content.validUntil || null,
  };
}

export async function listAdminQuotations() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("quotations")
    .select(selectAdmin)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data as QuoteRow[] | null) ?? []).map((row) => mapQuote(row, { includeInternal: true }));
}

export async function getAdminQuotation(id: string) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("quotations").select(selectAdmin).eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapQuote(data as QuoteRow, { includeInternal: true }) : null;
}

export async function listClientProjectsForQuotes() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("client_projects")
    .select("id, reference, project_name, status, estimated_price, client_id, clients ( name, business, email, phone )")
    .not("submitted_at", "is", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const client = row.clients as { name?: string; business?: string; email?: string; phone?: string } | null;
    return {
      id: row.id as string,
      reference: row.reference as string,
      projectName: row.project_name as string,
      status: row.status as string,
      estimatedPrice: row.estimated_price === null ? null : Number(row.estimated_price),
      clientId: row.client_id as string,
      clientName: client?.name ?? "",
      clientBusiness: client?.business ?? "",
      clientEmail: client?.email ?? "",
      clientPhone: client?.phone ?? "",
    };
  });
}

export type CreateQuotationInput = {
  projectId: string;
  content?: Partial<QuotationContent>;
  items?: QuotationItemInput[];
  status?: QuotationStatus;
};

export async function createQuotation(input: CreateQuotationInput) {
  const supabase = await createSupabaseServerClient();
  const { data: project, error: projectError } = await supabase
    .from("client_projects")
    .select("id, client_id, requirements, project_type, estimated_price")
    .eq("id", input.projectId)
    .maybeSingle();
  if (projectError || !project) throw new Error("Project not found.");

  const answers = new Map<string, string>();
  const { data: answerRows } = await supabase
    .from("project_answers")
    .select("value_text, questions!inner ( key )")
    .eq("project_id", input.projectId);
  for (const row of answerRows ?? []) {
    const joined = row.questions as { key?: string } | { key?: string }[] | null;
    const key = Array.isArray(joined) ? joined[0]?.key : joined?.key;
    if (key) answers.set(key, String(row.value_text ?? ""));
  }

  let pagesText = "";
  let featuresText = "";
  try {
    const pages = JSON.parse(answers.get("required_pages") || "[]") as unknown;
    if (Array.isArray(pages)) pagesText = pages.map(String).join(", ");
  } catch {
    pagesText = answers.get("required_pages") || "";
  }
  try {
    const features = JSON.parse(answers.get("features") || "[]") as unknown;
    if (Array.isArray(features)) featuresText = features.map(String).join(", ");
  } catch {
    featuresText = answers.get("features") || "";
  }

  const estimated = project.estimated_price === null ? null : Number(project.estimated_price);
  const content = defaultQuotationContent({
    overview: String(project.requirements ?? ""),
    scopeOfWork: answers.get("website_purpose") || String(project.requirements ?? ""),
    pagesText,
    featuresText,
    ...input.content,
  });
  const items =
    input.items && input.items.length
      ? input.items
      : estimated && estimated > 0
        ? [{ label: "Website design & development", quantity: 1, unitAmount: Math.round(estimated), sortOrder: 0 }]
        : [{ label: "Website design & development", quantity: 1, unitAmount: 0, sortOrder: 0 }];

  const { data: versions } = await supabase
    .from("quotations")
    .select("version")
    .eq("project_id", input.projectId)
    .order("version", { ascending: false })
    .limit(1);
  const version = ((versions?.[0]?.version as number | undefined) ?? 0) + 1;

  const { data: created, error } = await supabase
    .from("quotations")
    .insert({
      number: "",
      project_id: input.projectId,
      client_id: project.client_id,
      version,
      status: "draft",
      currency: "LKR",
      ...contentToRow(content),
    })
    .select("id")
    .single();
  if (error || !created) throw new Error(error?.message || "Could not create quotation.");

  const { error: itemsError } = await supabase.from("quotation_items").insert(
    items.map((item, index) => ({
      quotation_id: created.id,
      label: item.label.trim() || "Line item",
      quantity: item.quantity > 0 ? item.quantity : 1,
      unit_amount: Math.max(0, item.unitAmount),
      sort_order: item.sortOrder ?? index,
    })),
  );
  if (itemsError) throw new Error(itemsError.message);

  const full = await getAdminQuotation(created.id as string);
  if (!full) throw new Error("Could not load quotation.");
  const { notifyQuotationCreated } = await import("@/server/notifications/events");
  notifyQuotationCreated({
    projectId: input.projectId,
    quotationId: full.id,
    number: full.number,
  });
  return full;
}

export async function updateQuotation(
  id: string,
  input: { content: QuotationContent; items: QuotationItemInput[]; status?: QuotationStatus },
) {
  const supabase = await createSupabaseServerClient();
  const existing = await getAdminQuotation(id);
  if (!existing) throw new Error("Quotation not found.");

  const nextStatus = input.status && isQuotationStatus(input.status) ? input.status : existing.status;
  if (existing.status === "accepted") {
    throw new Error("An accepted quotation cannot be edited.");
  }
  if (nextStatus === "accepted" && !["sent", "viewed", "change_requested"].includes(existing.status)) {
    throw new Error("Only sent quotations can be marked accepted.");
  }

  const now = new Date().toISOString();
  const patch: Record<string, unknown> = {
    ...contentToRow(input.content),
    status: nextStatus,
  };
  if (nextStatus === "accepted") {
    patch.accepted_at = now;
    patch.change_request_message = "";
  }

  const { error } = await supabase.from("quotations").update(patch).eq("id", id).neq("status", "accepted");
  if (error) throw new Error(error.message);

  await supabase.from("quotation_items").delete().eq("quotation_id", id);
  const { error: itemsError } = await supabase.from("quotation_items").insert(
    input.items.map((item, index) => ({
      quotation_id: id,
      label: item.label.trim() || "Line item",
      quantity: item.quantity > 0 ? item.quantity : 1,
      unit_amount: Math.max(0, item.unitAmount),
      sort_order: item.sortOrder ?? index,
    })),
  );
  if (itemsError) throw new Error(itemsError.message);

  if ((nextStatus === "sent" && existing.status !== "sent") || nextStatus === "accepted") {
    await expireOlderProjectQuotations(existing.projectId, id);
  }

  if (nextStatus === "sent" || nextStatus === "viewed") {
    const { applyProjectWorkflow } = await import("@/server/projects/workflow");
    await applyProjectWorkflow({
      projectId: existing.projectId,
      status: "quotation_sent",
      onlyIfStatusIn: ["new_enquiry", "onboarding", "quotation_sent", "requirements_review"],
    });
  }

  if (nextStatus === "accepted") {
    const { applyProjectWorkflow } = await import("@/server/projects/workflow");
    await applyProjectWorkflow({
      projectId: existing.projectId,
      status: "advance_payment_pending",
      onlyIfStatusIn: [
        "new_enquiry",
        "onboarding",
        "quotation_sent",
        "quotation_accepted",
        "advance_payment_pending",
        "requirements_review",
      ],
    });
    await logProjectActivity({
      projectId: existing.projectId,
      actor: "admin",
      action: "quotation.accepted",
      summary: `Quotation ${existing.number} marked accepted`,
      meta: { quotationId: id },
    });
    const { notifyQuotationAccepted } = await import("@/server/notifications/events");
    notifyQuotationAccepted({
      projectId: existing.projectId,
      quotationId: id,
      number: existing.number,
    });
  }

  if (nextStatus === "sent" && existing.status !== "sent") {
    await logProjectActivity({
      projectId: existing.projectId,
      actor: "admin",
      action: "quotation.sent",
      summary: `Quotation ${existing.number} sent to client`,
      meta: { quotationId: id },
    });
    const { notifyQuotationSent } = await import("@/server/notifications/events");
    notifyQuotationSent({
      projectId: existing.projectId,
      quotationId: id,
      number: existing.number,
    });
  }

  const full = await getAdminQuotation(id);
  if (!full) throw new Error("Could not load quotation.");
  return full;
}

export async function deleteQuotation(id: string) {
  const existing = await getAdminQuotation(id);
  if (!existing) throw new Error("Quotation not found.");
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("quotations").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await logProjectActivity({
    projectId: existing.projectId,
    actor: "admin",
    action: "quotation.deleted",
    summary: `Deleted quotation ${existing.number}`,
    meta: { quotationId: id, status: existing.status },
  });
}

export async function sendQuotation(id: string) {
  const existing = await getAdminQuotation(id);
  if (!existing) throw new Error("Quotation not found.");
  if (existing.status === "accepted") throw new Error("This quotation is already accepted.");
  return updateQuotation(id, {
    content: existing,
    items: existing.items,
    status: "sent",
  });
}

export async function listUnreadChangeRequests() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("quotation_change_requests")
    .select(
      "id, message, created_at, read_at, quotation_id, project_id, quotations ( number, status ), client_projects ( reference, project_name )",
    )
    .is("read_at", null)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => {
    const quote = row.quotations as { number?: string; status?: string } | null;
    const project = row.client_projects as { reference?: string; project_name?: string } | null;
    return {
      id: row.id as string,
      message: row.message as string,
      createdAt: row.created_at as string,
      quotationId: row.quotation_id as string,
      quotationNumber: quote?.number ?? "",
      projectReference: project?.reference ?? "",
      projectName: project?.project_name ?? "",
    };
  });
}

export async function markChangeRequestRead(id: string) {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("quotation_change_requests")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
}

export type PortalQuotation = Omit<QuotationRecord, "internalNote" | "clientId" | "projectId">;

/** Strip admin-only / unnecessary identity fields before any portal JSON response. */
export function toPortalQuotation(quote: QuotationRecord): PortalQuotation {
  const {
    internalNote: _internalNote,
    clientId: _clientId,
    projectId: _projectId,
    ...safe
  } = quote;
  return safe;
}

async function expireOlderProjectQuotations(projectId: string, keepId: string) {
  const supabase = await createSupabaseServerClient();
  await supabase
    .from("quotations")
    .update({ status: "expired" })
    .eq("project_id", projectId)
    .neq("id", keepId)
    .in("status", ["draft", "sent", "viewed", "change_requested"]);
}

/** Portal: load one quotation for the signed-in project only. */
export async function getPortalQuotation(quotationId: string, projectId: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("quotations")
    .select(selectPortal)
    .eq("id", quotationId)
    .eq("project_id", projectId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const quote = mapQuote(data as unknown as QuoteRow, { includeInternal: false });
  if (quote.status === "draft") return null;
  return toPortalQuotation(quote);
}

export async function listPortalQuotations(projectId: string) {
  const supabase = createServiceClient();
  const { data, error } = await supabase
    .from("quotations")
    .select(selectPortal)
    .eq("project_id", projectId)
    .neq("status", "draft")
    .order("version", { ascending: false });
  if (error) throw new Error(error.message);
  return ((data as unknown as QuoteRow[] | null) ?? []).map((row) =>
    toPortalQuotation(mapQuote(row, { includeInternal: false })),
  );
}

export async function markQuotationViewed(quotationId: string, projectId: string) {
  const supabase = createServiceClient();
  const quote = await getPortalQuotation(quotationId, projectId);
  if (!quote) return null;
  if (quote.status === "sent") {
    await supabase
      .from("quotations")
      .update({ status: "viewed", viewed_at: new Date().toISOString() })
      .eq("id", quotationId)
      .eq("project_id", projectId)
      .eq("status", "sent");
    return getPortalQuotation(quotationId, projectId);
  }
  if (!quote.viewedAt) {
    await supabase
      .from("quotations")
      .update({ viewed_at: new Date().toISOString() })
      .eq("id", quotationId)
      .eq("project_id", projectId);
  }
  return quote;
}

export async function acceptQuotation(id: string) {
  const supabase = await createSupabaseServerClient();
  const quote = await getAdminQuotation(id);
  if (!quote) throw new Error("Quotation not found.");
  if (!["sent", "viewed", "change_requested"].includes(quote.status)) {
    throw new Error(
      quote.status === "accepted"
        ? "This quotation is already accepted."
        : "Send the quotation to the client before marking it accepted.",
    );
  }
  const { data: newer } = await supabase
    .from("quotations")
    .select("id")
    .eq("project_id", quote.projectId)
    .gt("version", quote.version)
    .neq("status", "draft")
    .limit(1)
    .maybeSingle();
  if (newer) throw new Error("A newer version of this quotation exists. Accept the latest version instead.");

  const { data: accepted, error } = await supabase
    .from("quotations")
    .update({
      status: "accepted",
      accepted_at: new Date().toISOString(),
      change_request_message: "",
    })
    .eq("id", id)
    .in("status", ["sent", "viewed", "change_requested"])
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!accepted) throw new Error("This quotation could not be accepted. Refresh and try again.");

  await expireOlderProjectQuotations(quote.projectId, id);

  const { applyProjectWorkflow } = await import("@/server/projects/workflow");
  await applyProjectWorkflow({
    projectId: quote.projectId,
    status: "advance_payment_pending",
    onlyIfStatusIn: [
      "new_enquiry",
      "onboarding",
      "quotation_sent",
      "quotation_accepted",
      "advance_payment_pending",
      "requirements_review",
    ],
  });

  await logProjectActivity({
    projectId: quote.projectId,
    actor: "admin",
    action: "quotation.accepted",
    summary: `Quotation ${quote.number} marked accepted`,
    meta: { quotationId: id },
  });
  const { notifyQuotationAccepted } = await import("@/server/notifications/events");
  notifyQuotationAccepted({ projectId: quote.projectId, quotationId: id, number: quote.number });

  const full = await getAdminQuotation(id);
  if (!full) throw new Error("Could not load quotation.");
  return full;
}

export async function requestQuotationChanges(quotationId: string, projectId: string, message: string) {
  const trimmed = message.trim();
  if (trimmed.length < 8) throw new Error("Please describe the changes you need (at least a short sentence).");
  if (trimmed.length > 4000) throw new Error("Please keep the change request under 4000 characters.");

  const supabase = createServiceClient();
  const quote = await getPortalQuotation(quotationId, projectId);
  if (!quote) throw new Error("Quotation not found.");
  if (!["sent", "viewed", "change_requested"].includes(quote.status)) {
    throw new Error("Changes cannot be requested for this quotation.");
  }

  if (quote.validUntil) {
    const expiry = new Date(`${quote.validUntil}T23:59:59+05:30`);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < Date.now()) {
      throw new Error("This quotation has expired.");
    }
  }

  const now = new Date().toISOString();
  const { data: updated, error } = await supabase
    .from("quotations")
    .update({
      status: "change_requested",
      change_requested_at: now,
      change_request_message: trimmed,
    })
    .eq("id", quotationId)
    .eq("project_id", projectId)
    .in("status", ["sent", "viewed", "change_requested"])
    .select("id")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!updated) throw new Error("Changes cannot be requested for this quotation.");

  const { error: reqError } = await supabase.from("quotation_change_requests").insert({
    quotation_id: quotationId,
    project_id: projectId,
    message: trimmed,
  });
  if (reqError) throw new Error(reqError.message);

  const { applyProjectWorkflow } = await import("@/server/projects/workflow");
  await applyProjectWorkflow({
    projectId,
    status: "quotation_sent",
    onlyIfStatusIn: ["quotation_sent"],
    useServiceRole: true,
  });

  await logProjectActivity({
    projectId,
    actor: "client",
    action: "quotation.change_requested",
    summary: `Client requested changes on quotation ${quote.number}`,
    meta: { quotationId },
    useServiceRole: true,
  });
  const { notifyQuotationChangeRequested } = await import("@/server/notifications/events");
  notifyQuotationChangeRequested({ projectId, quotationId, number: quote.number });

  return getPortalQuotation(quotationId, projectId);
}
