import "server-only";
import { existsSync, readFileSync } from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { formatLkr } from "@/lib/pricing/format";
import { quotationStatusLabels, type QuotationRecord, type QuotationStatus } from "@/lib/quotations/types";
import { siteConfig } from "@/lib/site";
import type { PortalQuotation } from "@/server/quotations/store";

const COLORS = {
  maroon: "#8B1E3F",
  gold: "#D9A441",
  ink: "#1A1418",
  muted: "#5C5458",
  line: "#E6E0E2",
  soft: "#F7F3EE",
  white: "#FFFFFF",
};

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

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function statusLabel(status: string) {
  if (status in quotationStatusLabels) {
    return quotationStatusLabels[status as QuotationStatus];
  }
  return status.replaceAll("_", " ").toUpperCase();
}

function readBrandFile(file: string): Buffer | null {
  try {
    if (!existsSync(/* turbopackIgnore: true */ file)) return null;
    return readFileSync(/* turbopackIgnore: true */ file);
  } catch {
    return null;
  }
}

function loadLogo(): Buffer | null {
  const official = path.join(process.cwd(), "public", "brand", "helacode-official.png");
  const fallback = path.join(process.cwd(), "public", "brand", "helacode-og.png");
  return readBrandFile(official) ?? readBrandFile(fallback);
}

/**
 * Build a professional agency quotation PDF.
 * Never includes internal admin notes or other clients' data.
 */
export async function buildQuotationPdf(quote: QuotationPdfInput): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    bufferPages: true,
    margins: { top: 48, bottom: 56, left: 48, right: 48 },
    info: {
      Title: `${quote.number} · HelaCode Quotation`,
      Author: siteConfig.name,
      Subject: `Official quotation for ${quote.projectName || "project"}`,
      Creator: siteConfig.name,
    },
  });

  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));

  const pageWidth = doc.page.width;
  const contentWidth = pageWidth - doc.page.margins.left - doc.page.margins.right;
  const left = doc.page.margins.left;
  const right = pageWidth - doc.page.margins.right;

  function ensureSpace(needed: number) {
    if (doc.y + needed > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
    }
  }

  function sectionTitle(title: string) {
    ensureSpace(48);
    doc.moveDown(0.6);
    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(COLORS.maroon)
      .text(title.toUpperCase(), left, doc.y, { characterSpacing: 1.2 });
    const y = doc.y + 4;
    doc
      .moveTo(left, y)
      .lineTo(left + 36, y)
      .strokeColor(COLORS.gold)
      .lineWidth(1.5)
      .stroke();
    doc.moveDown(0.55);
    doc.fillColor(COLORS.ink);
  }

  function bodyText(text: string) {
    const value = text.trim();
    if (!value) return;
    ensureSpace(40);
    doc.font("Helvetica").fontSize(10).fillColor(COLORS.ink).text(value, {
      width: contentWidth,
      align: "left",
      lineGap: 2.5,
    });
  }

  function metaPair(label: string, value: string, x: number, y: number, width: number) {
    doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted).text(label.toUpperCase(), x, y, {
      width,
      characterSpacing: 0.8,
    });
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(COLORS.ink)
      .text(value || "—", x, y + 12, { width });
  }

  // ── Header band ──────────────────────────────────────────────
  doc.rect(0, 0, pageWidth, 92).fill(COLORS.ink);
  doc.rect(0, 92, pageWidth, 4).fill(COLORS.maroon);

  const logo = loadLogo();
  if (logo) {
    try {
      doc.image(logo, left, 22, { height: 42, fit: [120, 42] });
    } catch {
      doc.font("Helvetica-Bold").fontSize(20).fillColor(COLORS.soft).text(siteConfig.name, left, 28);
    }
  } else {
    doc.font("Helvetica-Bold").fontSize(20).fillColor(COLORS.soft).text(siteConfig.name, left, 28);
  }

  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(COLORS.gold)
    .text("OFFICIAL QUOTATION", right - 160, 28, { width: 160, align: "right", characterSpacing: 1.4 });
  doc
    .font("Helvetica-Bold")
    .fontSize(14)
    .fillColor(COLORS.soft)
    .text(quote.number, right - 160, 44, { width: 160, align: "right" });
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor("#C4B8BC")
    .text(`Version ${quote.version} · ${statusLabel(String(quote.status))}`, right - 160, 64, {
      width: 160,
      align: "right",
    });

  doc.y = 116;

  // ── Intro ────────────────────────────────────────────────────
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(COLORS.muted)
    .text(
      "Prepared by HelaCode — websites, web applications, and digital products.",
      left,
      doc.y,
      { width: contentWidth },
    );
  doc.moveDown(0.8);

  const metaY = doc.y;
  const col = contentWidth / 2 - 8;
  metaPair("Date issued", formatDate(quote.issuedOn), left, metaY, col);
  metaPair("Valid until", formatDate(quote.validUntil), left + col + 16, metaY, col);
  doc.y = metaY + 36;

  // ── Client / Project cards ───────────────────────────────────
  ensureSpace(90);
  const cardY = doc.y;
  const cardH = 78;
  doc.roundedRect(left, cardY, col, cardH, 4).fillAndStroke(COLORS.soft, COLORS.line);
  doc.roundedRect(left + col + 16, cardY, col, cardH, 4).fillAndStroke(COLORS.soft, COLORS.line);

  doc.font("Helvetica").fontSize(8).fillColor(COLORS.maroon).text("CLIENT", left + 12, cardY + 10, {
    characterSpacing: 1,
  });
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(COLORS.ink)
    .text(quote.clientName || "—", left + 12, cardY + 24, { width: col - 24 });
  const clientLines = [quote.clientBusiness, quote.clientEmail, quote.clientPhone].filter(Boolean).join("\n");
  if (clientLines) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.muted)
      .text(clientLines, left + 12, cardY + 40, { width: col - 24 });
  }

  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(COLORS.maroon)
    .text("PROJECT", left + col + 28, cardY + 10, { characterSpacing: 1 });
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor(COLORS.ink)
    .text(quote.projectName || "—", left + col + 28, cardY + 24, { width: col - 24 });
  if (quote.projectReference) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(COLORS.muted)
      .text(quote.projectReference, left + col + 28, cardY + 40, { width: col - 24 });
  }

  doc.y = cardY + cardH + 16;

  // ── Content sections ─────────────────────────────────────────
  if (quote.overview.trim()) {
    sectionTitle("Project Overview");
    bodyText(quote.overview);
  }
  if (quote.scopeOfWork.trim()) {
    sectionTitle("Scope of Work");
    bodyText(quote.scopeOfWork);
  }
  if (quote.pagesText.trim()) {
    sectionTitle("Pages");
    bodyText(quote.pagesText);
  }
  if (quote.featuresText.trim()) {
    sectionTitle("Features");
    bodyText(quote.featuresText);
  }

  // ── Pricing table ────────────────────────────────────────────
  sectionTitle("Pricing");
  ensureSpace(80);

  const colItem = contentWidth * 0.56;
  const colQty = contentWidth * 0.14;
  const colAmt = contentWidth * 0.3;
  const tableTop = doc.y;

  doc.rect(left, tableTop, contentWidth, 22).fill(COLORS.maroon);
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(COLORS.soft)
    .text("ITEM", left + 10, tableTop + 7, { width: colItem - 10, characterSpacing: 0.8 })
    .text("QTY", left + colItem, tableTop + 7, { width: colQty, align: "center", characterSpacing: 0.8 })
    .text("AMOUNT", left + colItem + colQty, tableTop + 7, {
      width: colAmt - 10,
      align: "right",
      characterSpacing: 0.8,
    });

  doc.y = tableTop + 22;
  const items = quote.items.length
    ? quote.items
    : [{ label: "Website design & development", quantity: 1, unitAmount: quote.total }];

  items.forEach((item, index) => {
    ensureSpace(28);
    const rowY = doc.y;
    if (index % 2 === 0) {
      doc.rect(left, rowY, contentWidth, 24).fill("#FAF7F5");
    }
    const amount = formatLkr(item.quantity * item.unitAmount);
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .fillColor(COLORS.ink)
      .text(item.label, left + 10, rowY + 7, { width: colItem - 14 })
      .text(String(item.quantity), left + colItem, rowY + 7, { width: colQty, align: "center" })
      .text(amount, left + colItem + colQty, rowY + 7, { width: colAmt - 10, align: "right" });
    doc.y = Math.max(doc.y, rowY + 24);
  });

  doc
    .moveTo(left, doc.y)
    .lineTo(right, doc.y)
    .strokeColor(COLORS.line)
    .lineWidth(1)
    .stroke();
  doc.moveDown(0.5);

  function totalsRow(label: string, value: string, bold = false, gold = false) {
    ensureSpace(20);
    const y = doc.y;
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(bold ? 11 : 10)
      .fillColor(gold ? COLORS.maroon : COLORS.ink)
      .text(label, left + contentWidth * 0.45, y, { width: contentWidth * 0.25, align: "right" })
      .text(value, left + contentWidth * 0.72, y, { width: contentWidth * 0.28 - 4, align: "right" });
    doc.moveDown(0.35);
  }

  totalsRow("Subtotal", formatLkr(quote.subtotal));
  if (quote.discountAmount > 0) {
    const label = quote.discountLabel.trim()
      ? `Discount (${quote.discountLabel})`
      : "Discount";
    totalsRow(label, `− ${formatLkr(quote.discountAmount)}`);
  }
  doc.moveDown(0.15);
  ensureSpace(28);
  doc.rect(left + contentWidth * 0.42, doc.y - 4, contentWidth * 0.58, 26).fill(COLORS.soft);
  totalsRow("Total (LKR)", formatLkr(quote.total), true, true);
  totalsRow(`Advance (${quote.advancePercent}%)`, formatLkr(quote.advanceAmount));
  totalsRow(`Balance (${quote.balancePercent}%)`, formatLkr(quote.balanceAmount));

  // ── Policies ─────────────────────────────────────────────────
  if (quote.timeline.trim()) {
    sectionTitle("Estimated Timeline");
    bodyText(quote.timeline);
  }
  if (quote.revisionPolicy.trim()) {
    sectionTitle("Revision Policy");
    bodyText(quote.revisionPolicy);
  }
  if (quote.clientResponsibilities.trim()) {
    sectionTitle("Client Responsibilities");
    bodyText(quote.clientResponsibilities);
  }
  if (quote.exclusions.trim()) {
    sectionTitle("Exclusions");
    bodyText(quote.exclusions);
  }
  if (quote.terms.trim()) {
    sectionTitle("Terms & Conditions");
    bodyText(quote.terms);
  }
  if (quote.paymentTerms.trim()) {
    sectionTitle("Payment Terms");
    bodyText(quote.paymentTerms);
  }
  if (quote.clientNote.trim()) {
    sectionTitle("Note for Client");
    bodyText(quote.clientNote);
  }

  // ── Acceptance ───────────────────────────────────────────────
  sectionTitle("Acceptance");
  ensureSpace(100);
  if (quote.acceptedAt) {
    bodyText(
      `This quotation was accepted on ${formatDate(quote.acceptedAt)}. Work proceeds according to the agreed scope, timeline, and payment terms.`,
    );
  } else {
    bodyText(
      "By accepting this quotation in the HelaCode Client Portal (or confirming in writing), the client agrees to the scope, pricing, timeline, revision policy, and terms stated above. Work begins after the advance payment clears, unless otherwise agreed.",
    );
  }

  doc.moveDown(1.2);
  ensureSpace(70);
  const sigY = doc.y;
  doc
    .moveTo(left, sigY + 36)
    .lineTo(left + 180, sigY + 36)
    .strokeColor(COLORS.line)
    .lineWidth(1)
    .stroke();
  doc
    .moveTo(left + contentWidth - 180, sigY + 36)
    .lineTo(right, sigY + 36)
    .stroke();
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text("Client acceptance", left, sigY + 42, { width: 180 })
    .text("HelaCode", left + contentWidth - 180, sigY + 42, { width: 180, align: "right" });

  // ── Closing band ─────────────────────────────────────────────
  doc.moveDown(2);
  ensureSpace(40);
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(COLORS.muted)
    .text(
      `${siteConfig.name} · ${siteConfig.url.replace(/^https?:\/\//, "")} · This document is confidential and intended for the named client only.`,
      left,
      doc.y,
      { width: contentWidth, align: "center" },
    );

  // Page numbers on every page
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i += 1) {
    doc.switchToPage(range.start + i);
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.muted)
      .text(`Page ${i + 1} of ${range.count}`, left, doc.page.height - 36, {
        width: contentWidth,
        align: "center",
      });
  }

  doc.end();

  await new Promise<void>((resolve, reject) => {
    doc.on("end", () => resolve());
    doc.on("error", reject);
  });

  return Buffer.concat(chunks);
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
