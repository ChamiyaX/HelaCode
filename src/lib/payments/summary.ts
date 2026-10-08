import { formatLkr } from "@/lib/pricing/format";
import type {
  PaymentStatus,
  ProjectPaymentRollupStatus,
  ProjectPaymentSummary,
} from "@/lib/payments/types";

export type PaymentAmountRow = {
  amount: number | string;
  status: string;
};

/** Amounts that count toward “paid” for remaining balance. */
export function countsTowardPaid(status: string): boolean {
  return status === "paid" || status === "partial";
}

export function sumPaidAmount(rows: PaymentAmountRow[]): number {
  return rows.reduce((sum, row) => {
    if (!countsTowardPaid(row.status)) return sum;
    const amount = Number(row.amount);
    return sum + (Number.isFinite(amount) ? amount : 0);
  }, 0);
}

export function rollupPaymentStatus(
  rows: PaymentAmountRow[],
  projectCost: number | null,
  amountPaid: number,
): ProjectPaymentRollupStatus {
  if (!rows.length) return "PENDING";

  const statuses = rows.map((row) => row.status);
  if (statuses.every((status) => status === "refunded")) return "REFUNDED";

  if (projectCost != null && projectCost > 0) {
    if (amountPaid <= 0) return "PENDING";
    if (amountPaid + 0.001 >= projectCost) return "PAID";
    return "PARTIAL";
  }

  if (amountPaid > 0) {
    if (statuses.every((status) => status === "paid" || status === "refunded")) {
      return statuses.some((status) => status === "paid") ? "PAID" : "REFUNDED";
    }
    return "PARTIAL";
  }

  if (statuses.some((status) => status === "partial")) return "PARTIAL";
  return "PENDING";
}

/**
 * Project cost preference: accepted quotation total → estimated price → null (custom).
 */
export function resolveProjectCost(input: {
  estimatedPrice: number | null;
  acceptedQuotationTotal: number | null;
}): number | null {
  if (input.acceptedQuotationTotal != null && input.acceptedQuotationTotal > 0) {
    return input.acceptedQuotationTotal;
  }
  if (input.estimatedPrice != null && input.estimatedPrice > 0) {
    return input.estimatedPrice;
  }
  return null;
}

export function buildPaymentSummary(input: {
  projectCost: number | null;
  payments: PaymentAmountRow[];
}): ProjectPaymentSummary {
  const amountPaid = Math.round(sumPaidAmount(input.payments) * 100) / 100;
  const remaining =
    input.projectCost == null ? null : Math.max(0, Math.round((input.projectCost - amountPaid) * 100) / 100);
  const status = rollupPaymentStatus(input.payments, input.projectCost, amountPaid);

  return {
    projectCost: input.projectCost,
    projectCostLabel: input.projectCost == null ? "Custom quote" : formatLkr(input.projectCost),
    amountPaid,
    amountPaidLabel: formatLkr(amountPaid),
    amountRemaining: remaining,
    amountRemainingLabel: remaining == null ? "—" : formatLkr(remaining),
    status,
    statusLabel: status,
  };
}

/** Map legacy unpaid → pending for display until migration is applied everywhere. */
export function normalizePaymentStatus(status: string): PaymentStatus | string {
  if (status === "unpaid") return "pending";
  return status;
}
