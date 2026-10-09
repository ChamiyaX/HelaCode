import type { InvoiceRecord } from "@/lib/invoices/types";
import type { PaymentRecord } from "@/lib/payments/types";

export function invoiceNumberFromNote(note: string) {
  return /Invoice (HC-INV-\d{4}-\d{3,})/.exec(note)?.[1] ?? "";
}

export function invoiceDeleteWarning(invoice: Pick<InvoiceRecord, "payments">) {
  const base = "This permanently deletes the invoice and its history. This cannot be undone.";
  if (invoice.payments.length === 0) return base;
  return `${base} It has ${invoice.payments.length} recorded payment(s); payments recorded from this invoice are deleted from the project too, while payments entered on the Payments page are kept. The project status does not roll back.`;
}

export function paymentDeleteWarning(payment: Pick<PaymentRecord, "note">) {
  const invoice = invoiceNumberFromNote(payment.note);
  return `This permanently deletes the payment record.${
    invoice ? ` The matching amount is also removed from invoice ${invoice}.` : ""
  } The project status does not roll back. This cannot be undone.`;
}
