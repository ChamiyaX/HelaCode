import "server-only";
import { existsSync, readFileSync } from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { displayProjectReference, invoiceStatusLabels, type InvoiceRecord } from "@/lib/invoices/types";
import { formatLkr } from "@/lib/pricing/format";
import { siteConfig } from "@/lib/site";

const COLORS = {
  maroon: "#8B1E3F",
  gold: "#D9A441",
  ink: "#1A1418",
  muted: "#5C5458",
  line: "#E6E0E2",
  soft: "#F7F3EE",
};

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value.includes("T") ? value : `${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function loadLogo(): Buffer | null {
  const official = path.join(process.cwd(), "public", "brand", "helacode-official.png");
  const fallback = path.join(process.cwd(), "public", "brand", "helacode-og.png");
  for (const file of [official, fallback]) {
    try {
      if (existsSync(/* turbopackIgnore: true */ file)) return readFileSync(/* turbopackIgnore: true */ file);
    } catch {
      // Missing brand file falls back to the wordmark.
    }
  }
  return null;
}

export async function buildInvoicePdf(invoice: InvoiceRecord): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    bufferPages: true,
    margins: { top: 48, bottom: 56, left: 48, right: 48 },
    info: {
      Title: `${invoice.number} · HelaCode Invoice`,
      Author: siteConfig.name,
      Subject: `Invoice for ${invoice.clientName || "client"}`,
      Creator: siteConfig.name,
    },
  });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));

  const pageWidth = doc.page.width;
  const left = doc.page.margins.left;
  const right = pageWidth - doc.page.margins.right;
  const contentWidth = right - left;

  function ensureSpace(needed: number) {
    if (doc.y + needed > doc.page.height - doc.page.margins.bottom) doc.addPage();
  }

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
  doc.font("Helvetica").fontSize(8).fillColor(COLORS.gold).text("INVOICE", right - 180, 26, {
    width: 180,
    align: "right",
    characterSpacing: 1.4,
  });
  doc.font("Helvetica-Bold").fontSize(13).fillColor(COLORS.soft).text(invoice.number, right - 180, 42, {
    width: 180,
    align: "right",
  });
  doc.font("Helvetica").fontSize(8).fillColor("#C4B8BC").text(invoiceStatusLabels[invoice.status], right - 180, 62, {
    width: 180,
    align: "right",
  });

  doc.y = 116;
  doc.fillColor(COLORS.ink);
  const metaY = doc.y;
  const col = contentWidth / 3;
  const pairs: [string, string][] = [
    ["Invoice date", formatDate(invoice.invoiceDate)],
    ["Due date", formatDate(invoice.dueDate)],
    ["Project reference", displayProjectReference(invoice.projectReference === "N/A" ? "" : invoice.projectReference)],
  ];
  pairs.forEach(([label, value], index) => {
    const x = left + col * index;
    doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted).text(label.toUpperCase(), x, metaY, { width: col - 8 });
    doc.font("Helvetica-Bold").fontSize(10).fillColor(COLORS.ink).text(value, x, metaY + 12, { width: col - 8 });
  });
  doc.y = metaY + 40;

  doc.font("Helvetica").fontSize(8).fillColor(COLORS.maroon).text("BILL TO", left, doc.y, { characterSpacing: 1 });
  doc.moveDown(0.4);
  const bill = [
    invoice.clientName,
    invoice.companyName,
    invoice.phone,
    invoice.email,
    invoice.billingAddress,
  ].filter((line) => line.trim());
  doc.font("Helvetica").fontSize(10).fillColor(COLORS.ink).text(bill.join("\n") || "—", { width: contentWidth });

  if (invoice.projectDetails.trim() && invoice.projectReference !== "N/A") {
    doc.moveDown(0.6);
    doc.font("Helvetica").fontSize(8).fillColor(COLORS.maroon).text("PROJECT", { characterSpacing: 1 });
    doc.moveDown(0.3);
    doc.font("Helvetica").fontSize(10).fillColor(COLORS.ink).text(invoice.projectDetails.trim(), { width: contentWidth });
  }

  doc.moveDown(0.8);
  ensureSpace(80);
  const tableTop = doc.y;
  doc.rect(left, tableTop, contentWidth, 22).fill(COLORS.soft);
  doc.fillColor(COLORS.ink).font("Helvetica-Bold").fontSize(8);
  doc.text("ITEM", left + 8, tableTop + 7, { width: contentWidth * 0.46 });
  doc.text("QTY", left + contentWidth * 0.5, tableTop + 7, { width: 50, align: "right" });
  doc.text("RATE", left + contentWidth * 0.64, tableTop + 7, { width: 70, align: "right" });
  doc.text("AMOUNT", left + contentWidth * 0.78, tableTop + 7, { width: contentWidth * 0.2, align: "right" });
  doc.y = tableTop + 28;
  doc.font("Helvetica").fontSize(10).fillColor(COLORS.ink);
  for (const item of invoice.items) {
    ensureSpace(28);
    const y = doc.y;
    doc.text(item.label, left + 8, y, { width: contentWidth * 0.46 });
    const rowBottom = doc.y;
    doc.text(String(item.quantity), left + contentWidth * 0.5, y, { width: 50, align: "right" });
    doc.text(formatLkr(item.unitAmount), left + contentWidth * 0.62, y, { width: 80, align: "right" });
    doc.text(formatLkr(item.lineTotal), left + contentWidth * 0.76, y, { width: contentWidth * 0.22, align: "right" });
    doc.y = Math.max(rowBottom, y + 16) + 6;
    doc.moveTo(left, doc.y).lineTo(right, doc.y).strokeColor(COLORS.line).lineWidth(0.5).stroke();
    doc.moveDown(0.35);
  }

  function totalRow(label: string, value: string, emphasize = false) {
    ensureSpace(20);
    doc
      .font(emphasize ? "Helvetica-Bold" : "Helvetica")
      .fontSize(emphasize ? 12 : 10)
      .fillColor(emphasize ? COLORS.maroon : COLORS.ink);
    const y = doc.y;
    doc.text(label, left + contentWidth * 0.45, y, { width: contentWidth * 0.28, align: "right" });
    doc.text(value, left + contentWidth * 0.74, y, { width: contentWidth * 0.26, align: "right" });
    doc.moveDown(0.35);
  }

  doc.moveDown(0.4);
  totalRow("Subtotal", formatLkr(invoice.subtotal));
  if (invoice.discountAmount > 0) totalRow("Discount", `− ${formatLkr(invoice.discountAmount)}`);
  if (invoice.taxEnabled && invoice.taxAmount > 0) totalRow(`Tax (${invoice.taxRate}%)`, formatLkr(invoice.taxAmount));
  totalRow("Grand total", formatLkr(invoice.total), true);
  totalRow("Amount paid", formatLkr(invoice.amountPaid));
  totalRow("Balance due", formatLkr(invoice.balanceDue), true);

  if (invoice.paymentTerms.trim()) {
    ensureSpace(48);
    doc.moveDown(0.6);
    doc.font("Helvetica").fontSize(8).fillColor(COLORS.maroon).text("PAYMENT TERMS", { characterSpacing: 1 });
    doc.moveDown(0.3);
    doc.font("Helvetica").fontSize(10).fillColor(COLORS.ink).text(invoice.paymentTerms.trim(), { width: contentWidth });
  }
  if (invoice.notes.trim()) {
    ensureSpace(48);
    doc.moveDown(0.5);
    doc.font("Helvetica").fontSize(8).fillColor(COLORS.maroon).text("NOTES", { characterSpacing: 1 });
    doc.moveDown(0.3);
    doc.font("Helvetica").fontSize(10).fillColor(COLORS.ink).text(invoice.notes.trim(), { width: contentWidth });
  }

  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i += 1) {
    doc.switchToPage(range.start + i);
    doc.font("Helvetica").fontSize(8).fillColor(COLORS.muted).text(
      `${siteConfig.name} · Invoice ${invoice.number} · Page ${i + 1} of ${range.count}`,
      left,
      doc.page.height - 36,
      { width: contentWidth, align: "center" },
    );
  }

  const finished = new Promise<void>((resolve) => doc.on("end", () => resolve()));
  doc.end();
  await finished;
  return Buffer.concat(chunks);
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
