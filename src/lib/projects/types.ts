import type { ManagedProjectStatus } from "@/lib/projects/statuses";
import type { ProjectEstimate } from "@/lib/pricing/types";
import type { QuotationRecord } from "@/lib/quotations/types";

export type ProjectPaymentSummaryStatus = "none" | "pending" | "partial" | "paid" | "refunded";

export type AdminProjectListItem = {
  id: string;
  reference: string;
  projectName: string;
  projectType: string;
  clientName: string;
  clientBusiness: string;
  estimatedPrice: number | null;
  quotationStatus: string;
  paymentStatus: ProjectPaymentSummaryStatus;
  status: ManagedProjectStatus | string;
  statusLabel: string;
  currentMilestone: string;
  progress: number;
  createdAt: string;
};

export type AdminAnswerRow = {
  key: string;
  label: string;
  step: number;
  display: string;
};

export type AdminPaymentRow = {
  id: string;
  reference: string;
  amount: number;
  status: string;
  paymentType: string;
  paymentMethod: string;
  paymentDate: string | null;
  paidAt: string | null;
  note: string;
  createdAt: string;
};

export type AdminFileRow = {
  id: string;
  name: string;
  category: string;
  mimeType: string;
  sizeBytes: number;
  uploadedBy: string;
  visibility: string;
  createdAt: string;
};

export type AdminMessageRow = {
  id: string;
  authorRole: string;
  senderName: string;
  kind: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type AdminMilestoneRow = {
  id: string;
  title: string;
  description: string;
  status: string;
  dueOn: string | null;
  sortOrder: number;
};

export type AdminActivityRow = {
  id: string;
  actor: "admin" | "client" | "system";
  action: string;
  summary: string;
  meta: Record<string, unknown>;
  createdAt: string;
};

export type AdminClientDetails = {
  id: string;
  name: string;
  email: string;
  phone: string;
  business: string;
};

export type AdminProjectDetail = {
  id: string;
  reference: string;
  projectName: string;
  projectType: string;
  requirements: string;
  status: ManagedProjectStatus | string;
  statusLabel: string;
  progress: number;
  currentMilestone: string;
  estimatedPrice: number | null;
  currency: "LKR";
  phone: string;
  email: string;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
  client: AdminClientDetails | null;
  answers: AdminAnswerRow[];
  pricing: ProjectEstimate;
  quotations: QuotationRecord[];
  payments: AdminPaymentRow[];
  paymentStatus: ProjectPaymentSummaryStatus;
  files: AdminFileRow[];
  messages: AdminMessageRow[];
  milestones: AdminMilestoneRow[];
  activity: AdminActivityRow[];
  assignableStatuses: ManagedProjectStatus[];
  journeyTitles: string[];
};

export type AdminProjectUpdateInput = {
  status?: string;
  progress?: number;
  currentMilestone?: string;
  applySuggestedProgress?: boolean;
};
