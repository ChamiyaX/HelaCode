export const quotationStatuses = [
  "draft",
  "sent",
  "viewed",
  "accepted",
  "change_requested",
  "expired",
  "rejected",
] as const;

export type QuotationStatus = (typeof quotationStatuses)[number];

export const quotationStatusLabels: Record<QuotationStatus, string> = {
  draft: "DRAFT",
  sent: "SENT",
  viewed: "VIEWED",
  accepted: "ACCEPTED",
  change_requested: "CHANGE_REQUESTED",
  expired: "EXPIRED",
  rejected: "REJECTED",
};

export type QuotationItemInput = {
  label: string;
  quantity: number;
  unitAmount: number;
  sortOrder?: number;
};

export type QuotationContent = {
  overview: string;
  scopeOfWork: string;
  pagesText: string;
  featuresText: string;
  discountAmount: number;
  discountLabel: string;
  advancePercent: number;
  balancePercent: number;
  timeline: string;
  revisionPolicy: string;
  clientResponsibilities: string;
  exclusions: string;
  terms: string;
  paymentTerms: string;
  clientNote: string;
  internalNote: string;
  validUntil: string | null;
  issuedOn: string;
};

export type QuotationRecord = QuotationContent & {
  id: string;
  number: string;
  projectId: string;
  clientId: string;
  version: number;
  status: QuotationStatus;
  currency: "LKR";
  items: QuotationItemInput[];
  subtotal: number;
  total: number;
  advanceAmount: number;
  balanceAmount: number;
  viewedAt: string | null;
  acceptedAt: string | null;
  rejectedAt: string | null;
  changeRequestedAt: string | null;
  changeRequestMessage: string;
  createdAt: string;
  updatedAt: string;
  projectReference?: string;
  projectName?: string;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string;
  clientBusiness?: string;
};

export function isQuotationStatus(value: string): value is QuotationStatus {
  return (quotationStatuses as readonly string[]).includes(value);
}

export function computeQuotationTotals(items: QuotationItemInput[], discountAmount: number, advancePercent: number) {
  const subtotal = items.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitAmount), 0);
  const discount = Math.max(0, Math.min(discountAmount, subtotal));
  const total = Math.max(0, subtotal - discount);
  const advance = Math.round((total * Math.max(0, Math.min(100, advancePercent))) / 100);
  const balance = Math.max(0, total - advance);
  return { subtotal, discount, total, advanceAmount: advance, balanceAmount: balance };
}
