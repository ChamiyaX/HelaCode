/**
 * Columns a portal response may return.
 * Admin-only fields are intentionally absent: internal notes, payment notes,
 * admin notifications, and files marked visibility = admin.
 */

export {
  managedProjectStatuses as clientProjectStatuses,
  managedProjectStatusLabels as clientProjectStatusLabels,
  type ManagedProjectStatus as ClientProjectStatus,
} from "@/lib/projects/statuses";

export const portalProjectColumns = [
  "id",
  "reference",
  "project_name",
  "project_type",
  "requirements",
  "status",
  "progress",
  "estimated_price",
  "currency",
  "current_milestone",
  "created_at",
  "updated_at",
] as const;

export const portalQuotationColumns = [
  "id",
  "number",
  "project_id",
  "version",
  "status",
  "currency",
  "valid_until",
  "client_note",
  "issued_on",
  "overview",
  "scope_of_work",
  "pages_text",
  "features_text",
  "discount_amount",
  "discount_label",
  "advance_percent",
  "balance_percent",
  "timeline",
  "revision_policy",
  "client_responsibilities",
  "exclusions",
  "terms",
  "payment_terms",
  "viewed_at",
  "accepted_at",
  "change_requested_at",
  "change_request_message",
  "created_at",
] as const;

export const portalPaymentColumns = [
  "id",
  "reference",
  "project_id",
  "quotation_id",
  "amount",
  "currency",
  "payment_type",
  "payment_method",
  "payment_date",
  "status",
  "paid_at",
  "created_at",
] as const;

export const portalFileColumns = [
  "id",
  "project_id",
  "name",
  "category",
  "mime_type",
  "size_bytes",
  "uploaded_by",
  "created_at",
] as const;
