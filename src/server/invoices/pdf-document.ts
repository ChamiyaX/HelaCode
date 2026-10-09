import "server-only";
import {
  invoicePaymentMethodLabels,
  invoiceStatusLabels,
  invoiceTypeLabels,
  type InvoiceRecord,
  type InvoiceStatus,
} from "@/lib/invoices/types";
import { resolveInvoiceStatus } from "@/lib/invoices/totals";
import { formatLkr } from "@/lib/pricing/format";
import { renderDocumentPdf, type DocumentTotalRow } from "@/server/pdf/document-layout";
import {
  formatPdfDate,
  pdfFields,
  pdfText,
  STUDIO_EMAIL,
  type PdfItem,
} from "@/server/pdf/helacode-pdf";

const INVOICE_NOTE = "This is a computer-generated invoice. No signature is required.";
const STUDIO_PHONE = "+94 70 600 20 99";

const paymentStatusLabels: Record<InvoiceStatus, string> = {
  draft: "DRAFT",
  issued: "UNPAID",
  partially_paid: "PARTIALLY PAID",
  paid: "PAID",
  overdue: "OVERDUE",
  cancelled: "CANCELLED",
};

/**
 * Status printed on the PDF. It is re-derived from the payment records so an invoice
 * can never read PAID unless recorded payments cover the total.
 */
function paymentStatus(invoice: InvoiceRecord) {
  const status = resolveInvoiceStatus({
    stored: invoice.status,
    dueDate: invoice.dueDate,
    total: invoice.total,
    amountPaid: invoice.amountPaid,
    paymentCount: invoice.payments.length,
  });
  return { status, label: paymentStatusLabels[status] ?? invoiceStatusLabels[status].toUpperCase() };
}

export async function buildInvoicePdf(invoice: InvoiceRecord): Promise<Buffer> {
  const { status, label } = paymentStatus(invoice);
  const issued = formatPdfDate(invoice.invoiceDate);
  const due = formatPdfDate(invoice.dueDate);

  const details = pdfText(invoice.projectDetails);
  const detailsAreLong = details.length > 90 || details.includes("\n");

  const items: PdfItem[] = invoice.items.map((item) => ({
    description: item.label,
    quantity: String(item.quantity),
    unitPrice: formatLkr(item.unitAmount),
    amount: formatLkr(item.lineTotal),
  }));

  const totals: DocumentTotalRow[] = [
    { label: "Subtotal", value: formatLkr(invoice.subtotal) },
    ...(invoice.discountAmount > 0
      ? [{ label: "Discount", value: `- ${formatLkr(invoice.discountAmount)}` }]
      : []),
    ...(invoice.taxEnabled && invoice.taxAmount > 0
      ? [{ label: `Tax (${invoice.taxRate}%)`, value: formatLkr(invoice.taxAmount) }]
      : []),
    { label: "Grand total", value: formatLkr(invoice.total), kind: "total" as const },
    { label: "Amount paid", value: formatLkr(invoice.amountPaid) },
    { label: "Balance due", value: formatLkr(invoice.balanceDue), kind: "balance" as const },
  ];

  const payments = [...invoice.payments]
    .sort((a, b) => a.paymentDate.localeCompare(b.paymentDate))
    .map((payment) => ({
      date: formatPdfDate(payment.paymentDate),
      method: invoicePaymentMethodLabels[payment.paymentMethod] ?? pdfText(payment.paymentMethod),
      reference: pdfText(payment.paymentReference),
      amount: formatLkr(payment.amount),
    }));

  const awaitingPayment =
    invoice.balanceDue > 0 && (status === "issued" || status === "partially_paid" || status === "overdue");
  const instructions = awaitingPayment
    ? `Please quote ${invoice.number} as the payment reference. Payment of ${formatLkr(invoice.balanceDue)} is due${due ? ` by ${due}` : ""}. For bank transfer details or any questions, contact ${STUDIO_EMAIL} or ${STUDIO_PHONE}.`
    : "";

  return renderDocumentPdf({
    kind: "INVOICE",
    title: `${invoice.number} · HelaCode Invoice`,
    subject: `Invoice for ${pdfText(invoice.clientName) || "client"}`,
    number: invoice.number,
    meta: [issued ? `Issued ${issued}` : "", due ? `Due ${due}` : ""],
    status: label,
    panels: [
      {
        title: "Bill to",
        fields: pdfFields([
          ["Name", invoice.clientName],
          ["Company", invoice.companyName],
          ["Phone", invoice.phone],
          ["Email", invoice.email],
          ["Address", invoice.billingAddress],
        ]),
      },
      {
        title: "Invoice",
        fields: pdfFields([
          ["Type", `${invoiceTypeLabels[invoice.invoiceType] ?? ""} invoice`.trim()],
          ["Reference", invoice.projectReference],
          ["Project", detailsAreLong ? "" : details],
        ]),
      },
    ],
    summaryTitle: "Invoice summary",
    summary: detailsAreLong ? [details] : [],
    tags: [],
    itemsTitle: "Invoice items",
    items,
    totals,
    payments,
    detailsTitle: "Payment instructions & terms",
    details: [
      { title: "Payment instructions", body: instructions },
      { title: "Payment terms", body: invoice.paymentTerms },
      { title: "Notes", body: invoice.notes },
    ],
    closing: status === "paid" ? "This invoice has been paid in full. Thank you for your business." : "",
    footerNote: INVOICE_NOTE,
  });
}

export function invoicePdfResponse(buffer: Buffer, number: string) {
  const filename = `${number.replace(/[^a-zA-Z0-9._-]+/g, "-") || "invoice"}.pdf`;
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
      "Content-Length": String(buffer.length),
      "X-Content-Type-Options": "nosniff",
    },
  });
}
