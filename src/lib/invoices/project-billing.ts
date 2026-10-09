import type { PaymentStatus, PaymentType } from "@/lib/payments/types";

const EPSILON = 0.005;

function money(value: number) {
  return Math.round(value * 100) / 100;
}

export type ProjectInvoicePlan = {
  kind: "advance" | "balance";
  amount: number;
};

/**
 * What the next project invoice should bill, based on the accepted quotation and what has
 * already been invoiced (draft and issued invoices count; cancelled ones do not).
 */
export function planProjectInvoice(input: {
  quoteTotal: number;
  advanceAmount: number;
  invoicedBefore: number;
}): ProjectInvoicePlan {
  const remaining = money(Math.max(0, input.quoteTotal - input.invoicedBefore));
  if (input.invoicedBefore <= EPSILON && input.advanceAmount > 0) {
    return { kind: "advance", amount: money(Math.min(input.advanceAmount, remaining)) };
  }
  return { kind: "balance", amount: remaining };
}

export type ProjectPaymentClassification = {
  paymentType: PaymentType;
  status: PaymentStatus;
  completesAdvance: boolean;
  completesFinal: boolean;
};

/**
 * Classify an invoice payment against the project's accepted quotation so the project-level
 * payment record, portal summary and delivery workflow stay in step.
 * Only money an admin has recorded is ever counted, nothing is marked paid automatically.
 */
export function classifyProjectPayment(input: {
  paidBefore: number;
  amount: number;
  advanceAmount: number | null;
  quotationTotal: number | null;
}): ProjectPaymentClassification {
  const { paidBefore, amount, advanceAmount, quotationTotal } = input;
  if (advanceAmount == null || quotationTotal == null || quotationTotal <= 0) {
    return { paymentType: "other", status: "paid", completesAdvance: false, completesFinal: false };
  }
  const paidAfter = money(paidBefore + amount);

  if (advanceAmount > 0 && paidBefore + EPSILON < advanceAmount) {
    const completesAdvance = paidAfter + EPSILON >= advanceAmount;
    return {
      paymentType: "advance",
      status: completesAdvance ? "paid" : "partial",
      completesAdvance,
      completesFinal: false,
    };
  }

  if (paidAfter + EPSILON >= quotationTotal) {
    return { paymentType: "final", status: "paid", completesAdvance: false, completesFinal: true };
  }

  return { paymentType: "milestone", status: "paid", completesAdvance: false, completesFinal: false };
}
