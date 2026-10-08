import "server-only";
import { formatLkr } from "@/lib/pricing/format";
import { quotationStatusLabels, type QuotationRecord, type QuotationStatus } from "@/lib/quotations/types";
import { formatPdfDate, HelaPdf, pdfFields, pdfText, type PdfItem } from "@/server/pdf/helacode-pdf";
import type { PortalQuotation } from "@/server/quotations/store";

export type QuotationPdfInput = {
  number: string;
  version: number;
  status: QuotationStatus | string;
  issuedOn: string;
  validUntil: string | null;
  acceptedAt: string | null;
  clientName?: string;
  clientBusiness?: string;
  clientEmail?: string;
  clientPhone?: string;
  projectName?: string;
  projectReference?: string;
  overview: string;
  scopeOfWork: string;
  pagesText: string;
  featuresText: string;
  items: { label: string; quantity: number; unitAmount: number }[];
  subtotal: number;
  discountAmount: number;
  discountLabel: string;
  total: number;
  advancePercent: number;
  balancePercent: number;
  advanceAmount: number;
  balanceAmount: number;
  timeline: string;
  revisionPolicy: string;
  clientResponsibilities: string;
  exclusions: string;
  terms: string;
  paymentTerms: string;
  clientNote: string;
};

/** Map portal/admin quotation records into PDF-safe fields (never includes internalNote). */
export function toQuotationPdfInput(quote: QuotationRecord | PortalQuotation): QuotationPdfInput {
  return {
    number: quote.number,
    version: quote.version,
    status: quote.status,
    issuedOn: quote.issuedOn,
    validUntil: quote.validUntil,
    acceptedAt: quote.acceptedAt,
    clientName: quote.clientName,
    clientBusiness: quote.clientBusiness,
    clientEmail: quote.clientEmail,
    clientPhone: quote.clientPhone,
    projectName: quote.projectName,
    projectReference: quote.projectReference,
    overview: quote.overview,
    scopeOfWork: quote.scopeOfWork,
    pagesText: quote.pagesText,
    featuresText: quote.featuresText,
    items: quote.items,
    subtotal: quote.subtotal,
    discountAmount: quote.discountAmount,
    discountLabel: quote.discountLabel,
    total: quote.total,
    advancePercent: quote.advancePercent,
    balancePercent: quote.balancePercent,
    advanceAmount: quote.advanceAmount,
    balanceAmount: quote.balanceAmount,
    timeline: quote.timeline,
    revisionPolicy: quote.revisionPolicy,
    clientResponsibilities: quote.clientResponsibilities,
    exclusions: quote.exclusions,
    terms: quote.terms,
    paymentTerms: quote.paymentTerms,
    clientNote: quote.clientNote,
  };
}

function statusLabel(status: string) {
  if (status in quotationStatusLabels) {
    const raw = quotationStatusLabels[status as QuotationStatus].replaceAll("_", " ");
    return raw.charAt(0) + raw.slice(1).toLowerCase();
  }
  return status.replaceAll("_", " ");
}

/**
 * Build a professional agency quotation PDF.
 * Never includes internal admin notes or other clients' data.
 */
export async function buildQuotationPdf(quote: QuotationPdfInput): Promise<Buffer> {
  const issued = formatPdfDate(quote.issuedOn);
  const meta = [issued, quote.version ? `Version ${quote.version}` : "", statusLabel(String(quote.status))]
    .filter(Boolean)
    .join("   ·   ");

  const pdf = HelaPdf.open({
    title: `${quote.number} · HelaCode Quotation`,
    subject: `Official quotation for ${pdfText(quote.projectName) || "project"}`,
    kicker: "QUOTATION",
    number: quote.number,
  });

  pdf.coverHeader(meta);

  const validUntil = formatPdfDate(quote.validUntil);
  const client = pdfFields([
    ["Name", quote.clientName],
    ["Company", quote.clientBusiness],
    ["Phone", quote.clientPhone],
    ["Email", quote.clientEmail],
    ["Valid until", validUntil],
  ]);
  const project = pdfFields([
    ["Name", quote.projectName],
    ["Reference", quote.projectReference],
  ]);

  pdf.parties(
    client.length ? { title: "Client", fields: client } : null,
    project.length ? { title: "Project", fields: project } : null,
  );

  pdf.prose("Project overview", quote.overview);
  pdf.prose("Scope of work", quote.scopeOfWork);
  pdf.prose("Pages", quote.pagesText);
  pdf.prose("Features", quote.featuresText);

  const source = quote.items.length
    ? quote.items
    : [{ label: "Website design & development", quantity: 1, unitAmount: quote.total }];
  const items: PdfItem[] = source.map((item) => ({
    description: item.label,
    quantity: String(item.quantity),
    unitPrice: formatLkr(item.unitAmount),
    amount: formatLkr(item.quantity * item.unitAmount),
  }));

  pdf.section("Pricing");
  pdf.items(items);

  const discountLabel = pdfText(quote.discountLabel);
  pdf.summary([
    { label: "Subtotal", value: formatLkr(quote.subtotal) },
    ...(quote.discountAmount > 0
      ? [
          {
            label: discountLabel ? `Discount (${discountLabel})` : "Discount",
            value: `- ${formatLkr(quote.discountAmount)}`,
          },
        ]
      : []),
    { label: "Total", value: formatLkr(quote.total), strong: true },
    { label: `Advance (${quote.advancePercent}%)`, value: formatLkr(quote.advanceAmount) },
    { label: `Balance (${quote.balancePercent}%)`, value: formatLkr(quote.balanceAmount) },
  ]);

  pdf.prose("Timeline", quote.timeline);
  pdf.prose("Revision policy", quote.revisionPolicy);
  pdf.prose("Client responsibilities", quote.clientResponsibilities);
  pdf.prose("Exclusions", quote.exclusions);
  pdf.prose("Terms & conditions", quote.terms);
  pdf.prose("Payment terms", quote.paymentTerms);
  pdf.prose("Note", quote.clientNote);

  pdf.section("Acceptance");
  if (quote.acceptedAt) {
    pdf.paragraph(
      `This quotation was accepted on ${formatPdfDate(quote.acceptedAt)}. Work proceeds according to the agreed scope, timeline, and payment terms.`,
    );
  } else {
    pdf.paragraph(
      "By accepting this quotation in the HelaCode Client Portal, or confirming in writing, the client agrees to the scope, pricing, timeline, revision policy, and terms stated above. Work begins after the advance payment clears, unless otherwise agreed.",
    );
    pdf.signatures();
  }

  return pdf.finish();
}

export function quotationPdfFilename(number: string) {
  const safe = number.replace(/[^a-zA-Z0-9._-]+/g, "-");
  return `${safe || "quotation"}.pdf`;
}

export function quotationPdfResponse(buffer: Buffer, number: string, disposition: "inline" | "attachment" = "attachment") {
  const filename = quotationPdfFilename(number);
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      "Cache-Control": "private, no-store",
      "Content-Length": String(buffer.length),
      "X-Content-Type-Options": "nosniff",
    },
  });
}
