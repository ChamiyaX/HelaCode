import type { InvoiceItemInput, InvoiceStatus, InvoiceTotals } from "@/lib/invoices/types";

function money(value: number) {
  return Math.round(value * 100) / 100;
}

export function computeInvoiceTotals(input: {
  items: InvoiceItemInput[];
  discountAmount: number;
  taxEnabled: boolean;
  taxRate: number;
  amountPaid: number;
}): InvoiceTotals {
  const subtotal = money(
    input.items.reduce((sum, item) => sum + Math.max(0, item.quantity) * Math.max(0, item.unitAmount), 0),
  );
  const discountAmount = money(Math.min(Math.max(0, input.discountAmount), subtotal));
  const taxable = money(subtotal - discountAmount);
  const taxAmount = input.taxEnabled ? money(taxable * (Math.min(100, Math.max(0, input.taxRate)) / 100)) : 0;
  const total = money(taxable + taxAmount);
  const amountPaid = money(Math.max(0, input.amountPaid));
  const balanceDue = money(Math.max(0, total - amountPaid));
  return { subtotal, discountAmount, taxAmount, total, amountPaid, balanceDue };
}

/** Status shown to admin and on the PDF. Paid only when a payment record covers the total. */
export function resolveInvoiceStatus(input: {
  stored: InvoiceStatus;
  dueDate: string | null;
  total: number;
  amountPaid: number;
  paymentCount: number;
  today?: string;
}): InvoiceStatus {
  if (input.stored === "draft" || input.stored === "cancelled") return input.stored;
  const covered = input.paymentCount > 0 && input.amountPaid >= input.total;
  if (covered) return "paid";
  const today = input.today ?? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
  const overdue = Boolean(input.dueDate && input.dueDate < today && input.amountPaid < input.total);
  if (overdue) return "overdue";
  if (input.paymentCount > 0 && input.amountPaid > 0) return "partially_paid";
  return "issued";
}
