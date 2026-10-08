import "server-only";
import { invoiceStatusLabels, type InvoiceRecord, type InvoiceStatus } from "@/lib/invoices/types";
import { formatLkr } from "@/lib/pricing/format";
import { formatPdfDate, HelaPdf, pdfFields, pdfText, type PdfItem } from "@/server/pdf/helacode-pdf";

const paymentStatusLabels: Record<InvoiceStatus, string> = {
  draft: "DRAFT",
  issued: "UNPAID",
  partially_paid: "PARTIALLY PAID",
  paid: "PAID",
  overdue: "OVERDUE",
  cancelled: "CANCELLED",
};

function paymentStatus(status: InvoiceStatus) {
  return paymentStatusLabels[status] ?? invoiceStatusLabels[status].toUpperCase();
}

export async function buildInvoicePdf(invoice: InvoiceRecord): Promise<Buffer> {
  const issued = formatPdfDate(invoice.invoiceDate);
  const due = formatPdfDate(invoice.dueDate);
  const meta = [issued ? `Issued ${issued}` : "", due ? `Due ${due}` : "", paymentStatus(invoice.status)]
    .filter(Boolean)
    .join("   ·   ");

  const pdf = HelaPdf.open({
    title: `${invoice.number} · HelaCode Invoice`,
    subject: `Invoice for ${pdfText(invoice.clientName) || "client"}`,
    kicker: "INVOICE",
    number: invoice.number,
  });

  pdf.coverHeader(meta);

  const client = pdfFields([
    ["Name", invoice.clientName],
    ["Company", invoice.companyName],
    ["Phone", invoice.phone],
    ["Email", invoice.email],
    ["Address", invoice.billingAddress],
  ]);
  const reference = pdfText(invoice.projectReference);
  const details = pdfText(invoice.projectDetails);
  const detailsAreLong = details.length > 180 || details.includes("\n");
  const project = pdfFields([
    ["Reference", reference],
    ["Details", detailsAreLong ? "" : details],
  ]);

  pdf.parties(
    client.length ? { title: "Bill to", fields: client } : null,
    project.length ? { title: "Project", fields: project } : null,
  );
  if (detailsAreLong) pdf.prose(reference ? "Project details" : "Project", details);

  const items: PdfItem[] = invoice.items.map((item) => ({
    description: item.label,
    quantity: String(item.quantity),
    unitPrice: formatLkr(item.unitAmount),
    amount: formatLkr(item.lineTotal),
  }));
  if (items.length) {
    pdf.section("Invoice items");
    pdf.items(items);
  }

  pdf.summary([
    { label: "Subtotal", value: formatLkr(invoice.subtotal) },
    ...(invoice.discountAmount > 0
      ? [{ label: "Discount", value: `- ${formatLkr(invoice.discountAmount)}` }]
      : []),
    ...(invoice.taxEnabled && invoice.taxAmount > 0
      ? [{ label: `Tax (${invoice.taxRate}%)`, value: formatLkr(invoice.taxAmount) }]
      : []),
    { label: "Grand total", value: formatLkr(invoice.total), strong: true },
    { label: "Amount paid", value: formatLkr(invoice.amountPaid) },
    { label: "Balance due", value: formatLkr(invoice.balanceDue), strong: true },
  ]);

  pdf.prose("Payment status", paymentStatus(invoice.status));
  pdf.prose("Payment terms", invoice.paymentTerms);
  pdf.prose("Notes", invoice.notes);

  return pdf.finish();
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
