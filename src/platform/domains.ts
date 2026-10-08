/**
 * Domain names for later phases.
 * Persisted client jobs are public.client_projects (see supabase/PLATFORM_SCHEMA.md).
 * public.projects remains the portfolio case-study table.
 */

export type ActorRole = "visitor" | "client" | "admin";

export type ClientAccount = {
  id: string;
  name: string;
  email: string;
  phone: string;
  business: string;
};

export type QuestionnaireFieldType = "text" | "textarea" | "select" | "multiselect" | "number" | "boolean";

export type QuestionnaireField = {
  id: string;
  label: string;
  type: QuestionnaireFieldType;
  required: boolean;
  options?: string[];
  help?: string;
};

export type QuestionnaireTemplate = {
  id: string;
  serviceSlug: string;
  title: string;
  fields: QuestionnaireField[];
  published: boolean;
};

export type QuestionnaireResponse = {
  id: string;
  templateId: string;
  clientId: string;
  enquiryId?: string;
  answers: Record<string, string | number | boolean | string[]>;
  submittedAt: string;
};

/** A non-binding figure. It is not a quotation and not a payment. */
export type Estimate = {
  id: string;
  responseId: string;
  currency: "LKR";
  amount: number | null;
  label: string;
  assumptions: string[];
};

export type QuotationStatus = "draft" | "sent" | "accepted" | "declined" | "expired";

export type QuotationLine = {
  id: string;
  label: string;
  amount: number;
};

export type Quotation = {
  id: string;
  clientId: string;
  enquiryId?: string;
  estimateId?: string;
  version: number;
  status: QuotationStatus;
  currency: "LKR";
  lines: QuotationLine[];
  validUntil: string | null;
};

/** A client job in client_projects. Login is reference + phone. Not a portfolio project. */
export type ClientProject = {
  id: string;
  reference: string;
  clientId: string;
  projectName: string;
  phoneDigits: string;
  status:
    | "onboarding"
    | "new_enquiry"
    | "quotation_sent"
    | "quotation_accepted"
    | "advance_payment_pending"
    | "requirements_review"
    | "ui_design"
    | "in_progress"
    | "client_review"
    | "revisions"
    | "final_approval"
    | "final_payment_pending"
    | "ready_for_launch"
    | "live"
    | "completed"
    | "on_hold"
    | "cancelled";
  projectType?: string;
  progress: number;
  currentMilestone?: string;
};

export type PaymentStatus = "pending" | "partial" | "paid" | "refunded";

export type PaymentRecord = {
  id: string;
  projectId: string;
  quotationId?: string;
  amount: number;
  currency: "LKR";
  status: PaymentStatus;
  reference: string;
  paymentType?: "advance" | "milestone" | "final" | "other";
  paymentMethod?: "bank_transfer" | "cash" | "card" | "other";
  paymentDate?: string | null;
};

export type SharedFile = {
  id: string;
  projectId: string;
  name: string;
  storagePath: string;
  uploadedBy: "admin" | "client";
  category?: string;
  mimeType?: string;
  sizeBytes?: number;
  visibility?: "client" | "admin";
};

export type ThreadMessage = {
  id: string;
  projectId: string;
  authorRole: Exclude<ActorRole, "visitor">;
  senderName?: string;
  kind?: string;
  body: string;
  attachmentFileId?: string | null;
  readAt?: string | null;
  createdAt: string;
};
