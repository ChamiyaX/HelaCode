export const paymentTypes = ["advance", "milestone", "final", "other"] as const;
export type PaymentType = (typeof paymentTypes)[number];

export const paymentTypeLabels: Record<PaymentType, string> = {
  advance: "Advance",
  milestone: "Milestone",
  final: "Final",
  other: "Other",
};

export const paymentMethods = ["bank_transfer", "cash", "card", "other"] as const;
export type PaymentMethod = (typeof paymentMethods)[number];

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  card: "Card",
  other: "Other",
};

export const paymentStatuses = ["pending", "paid", "partial", "refunded"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  pending: "PENDING",
  paid: "PAID",
  partial: "PARTIAL",
  refunded: "REFUNDED",
};

/** Project-level rollup shown in admin lists and the client portal. */
export type ProjectPaymentRollupStatus = "PENDING" | "PAID" | "PARTIAL" | "REFUNDED";

export type PaymentRecord = {
  id: string;
  reference: string;
  projectId: string;
  quotationId: string | null;
  amount: number;
  currency: "LKR";
  paymentType: PaymentType;
  paymentMethod: PaymentMethod;
  paymentDate: string | null;
  status: PaymentStatus;
  paidAt: string | null;
  note: string;
  createdAt: string;
  updatedAt: string;
  projectReference?: string;
  projectName?: string;
  clientName?: string;
};

export type PaymentInput = {
  projectId: string;
  quotationId?: string | null;
  amount: number;
  paymentType: PaymentType;
  paymentMethod: PaymentMethod;
  paymentDate: string | null;
  status: PaymentStatus;
  note?: string;
};

export type PaymentProjectOption = {
  id: string;
  reference: string;
  projectName: string;
  clientName: string;
  estimatedPrice: number | null;
  acceptedQuotationId: string | null;
  acceptedQuotationTotal: number | null;
};

export type ProjectPaymentSummary = {
  projectCost: number | null;
  projectCostLabel: string;
  amountPaid: number;
  amountPaidLabel: string;
  amountRemaining: number | null;
  amountRemainingLabel: string;
  status: ProjectPaymentRollupStatus;
  statusLabel: ProjectPaymentRollupStatus;
};

export function isPaymentType(value: string): value is PaymentType {
  return (paymentTypes as readonly string[]).includes(value);
}

export function isPaymentMethod(value: string): value is PaymentMethod {
  return (paymentMethods as readonly string[]).includes(value);
}

export function isPaymentStatus(value: string): value is PaymentStatus {
  return (paymentStatuses as readonly string[]).includes(value);
}
