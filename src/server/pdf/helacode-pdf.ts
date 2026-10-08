import "server-only";
import { existsSync, readFileSync } from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import { siteConfig } from "@/lib/site";

/** Print palette taken from the site tokens. Body copy stays dark so A4 prints cleanly. */
export const pdfColors = {
  obsidian: "#0d0b0e",
  maroon: "#8b1e3f",
  gold: "#d9a441",
  ink: "#1a1418",
  muted: "#756b72",
  cool: "#b7adb2",
  line: "#e4ddd8",
  soft: "#f7f3ee",
  paper: "#ffffff",
  zebra: "#faf7f5",
} as const;

const STUDIO_EMAIL = "helacode.lk@gmail.com";

export function pdfWebsiteLabel() {
  try {
    const host = new URL(siteConfig.url).host.replace(/^www\./, "");
    if (!host || host.includes("localhost") || host.endsWith(".vercel.app")) return "helacode.lk";
    return host;
  } catch {
    return "helacode.lk";
  }
}

export function formatPdfDate(value: string | null | undefined) {
  const raw = (value ?? "").trim();
  if (!raw) return "";
  const date = new Date(raw.includes("T") ? raw : `${raw}T12:00:00`);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/** Blank and "N/A" values are omitted. Line breaks inside real copy are kept. */
export function pdfText(value: string | null | undefined) {
  const normalized = (value ?? "").replace(/\r\n/g, "\n").trim();
  if (!normalized) return "";
  const flat = normalized.replace(/\s+/g, " ").trim();
  if (/^(n\/a|na|—|-)$/i.test(flat)) return "";
  return normalized.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n");
}

export type PdfField = { label: string; value: string };

export function pdfFields(pairs: [string, string | null | undefined][]): PdfField[] {
  return pairs
    .map(([label, value]) => ({ label, value: pdfText(value) }))
    .filter((field) => field.value);
}

export type PdfItem = {
  description: string;
  quantity: string;
  unitPrice: string;
  amount: string;
};

export type PdfSummaryRow = {
  label: string;
  value: string;
  strong?: boolean;
};

type HelaPdfOptions = {
  title: string;
  subject: string;
  kicker: string;
  number: string;
};

function readBrandFile(file: string): Buffer | null {
  try {
    if (!existsSync(/* turbopackIgnore: true */ file)) return null;
    return readFileSync(/* turbopackIgnore: true */ file);
  } catch {
    return null;
  }
}

function loadMark(): Buffer | null {
  const dir = path.join(process.cwd(), "public", "brand");
  return (
    readBrandFile(path.join(dir, "helacode-pdf-mark.png")) ??
    readBrandFile(path.join(dir, "helacode-official.png")) ??
    readBrandFile(path.join(dir, "helacode-og.png"))
  );
}

/**
 * Shared A4 layout for quotations and invoices.
 * Text is placed explicitly and page breaks are taken only when the next
 * block does not fit. Footer text is drawn with a fixed height so PDFKit
 * does not append a blank page for the bottom margin.
 */
export class HelaPdf {
  readonly doc: PDFKit.PDFDocument;
  readonly left: number;
  readonly right: number;
  readonly contentWidth: number;
  private readonly chunks: Buffer[] = [];
  private readonly kicker: string;
  private readonly number: string;
  private readonly mark: Buffer | null;

  private constructor(options: HelaPdfOptions) {
    this.kicker = options.kicker;
    this.number = options.number;
    this.mark = loadMark();
    this.doc = new PDFDocument({
      size: "A4",
      bufferPages: true,
      autoFirstPage: true,
      margins: { top: 48, bottom: 50, left: 42, right: 42 },
      info: {
        Title: options.title,
        Author: siteConfig.name,
        Subject: options.subject,
        Creator: siteConfig.name,
      },
    });
    this.doc.on("data", (chunk: Buffer) => this.chunks.push(chunk));
    this.left = this.doc.page.margins.left;
    this.right = this.doc.page.width - this.doc.page.margins.right;
    this.contentWidth = this.right - this.left;
    this.doc.on("pageAdded", () => {
      this.continuationHeader();
    });
  }

  static open(options: HelaPdfOptions) {
    return new HelaPdf(options);
  }

  private maxY() {
    return this.doc.page.maxY();
  }

  private bodyHeight() {
    return this.maxY() - this.doc.page.margins.top;
  }

  /** Start a new page only when `needed` cannot fit in the remaining body. */
  ensure(needed: number) {
    if (needed >= this.bodyHeight() - 4) return;
    if (this.doc.y + needed <= this.maxY() - 0.5) return;
    this.doc.addPage();
  }

  private place(
    text: string,
    x: number,
    y: number,
    options: PDFKit.Mixins.TextOptions & { width?: number; align?: "left" | "center" | "right" },
  ) {
    const savedX = this.doc.x;
    const savedY = this.doc.y;
    this.doc.text(text, x, y, {
      lineBreak: false,
      height: 14,
      ...options,
    });
    this.doc.x = savedX;
    this.doc.y = savedY;
  }

  private wrap(text: string, width: number) {
    const lines: string[] = [];
    for (const block of text.replace(/\r\n/g, "\n").split("\n")) {
      const words = block.trim().split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push("");
        continue;
      }
      let line = "";
      const pushLong = (token: string) => {
        let chunk = "";
        for (const char of token) {
          const next = chunk + char;
          if (this.doc.widthOfString(next) > width && chunk) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk = next;
          }
        }
        return chunk;
      };
      for (const word of words) {
        const trial = line ? `${line} ${word}` : word;
        if (this.doc.widthOfString(trial) <= width) {
          line = trial;
          continue;
        }
        if (line) lines.push(line);
        line = this.doc.widthOfString(word) <= width ? word : pushLong(word);
      }
      if (line) lines.push(line);
    }
    return lines.length ? lines : [""];
  }

  coverHeader(meta: string) {
    const pageWidth = this.doc.page.width;
    this.doc.save();
    this.doc.rect(0, 0, pageWidth, 64).fill(pdfColors.obsidian);
    this.doc.rect(0, 64, pageWidth, 2.5).fill(pdfColors.maroon);
    this.doc.restore();

    let textX = this.left;
    if (this.mark) {
      try {
        this.doc.image(this.mark, this.left, 16, { height: 32 });
        textX = this.left + 54;
      } catch {
        textX = this.left;
      }
    }

    this.doc.font("Helvetica-Bold").fontSize(13).fillColor(pdfColors.soft);
    this.place(siteConfig.name, textX, 18, { width: 160 });
    this.doc.font("Helvetica").fontSize(8).fillColor(pdfColors.cool);
    this.place(`${pdfWebsiteLabel()}   ·   ${STUDIO_EMAIL}`, textX, 35, { width: 230 });

    this.doc.font("Helvetica").fontSize(8).fillColor(pdfColors.gold);
    this.place(this.kicker, this.left, 16, {
      width: this.contentWidth,
      align: "right",
      characterSpacing: 1.2,
    });
    this.doc.font("Helvetica-Bold").fontSize(11).fillColor(pdfColors.soft);
    this.place(this.number, this.left, 30, { width: this.contentWidth, align: "right" });
    if (meta.trim()) {
      this.doc.font("Helvetica").fontSize(8).fillColor(pdfColors.cool);
      const lines = this.wrap(meta.trim(), this.contentWidth * 0.5);
      lines.slice(0, 2).forEach((line, index) => {
        this.place(line, this.left, 44 + index * 10, { width: this.contentWidth, align: "right" });
      });
    }

    this.doc.x = this.left;
    this.doc.y = 80;
    this.doc.fillColor(pdfColors.ink);
  }

  private continuationHeader() {
    const savedX = this.doc.x;
    const savedY = this.doc.y;
    this.doc.save();
    this.doc.font("Helvetica").fontSize(8).fillColor(pdfColors.muted);
    this.place(siteConfig.name, this.left, 18, { width: this.contentWidth * 0.45 });
    this.doc.font("Helvetica").fontSize(8).fillColor(pdfColors.maroon);
    this.place(`${this.kicker}   ·   ${this.number}`, this.left, 18, {
      width: this.contentWidth,
      align: "right",
    });
    this.doc
      .moveTo(this.left, 34)
      .lineTo(this.right, 34)
      .strokeColor(pdfColors.gold)
      .lineWidth(0.8)
      .stroke();
    this.doc.restore();
    this.doc.x = savedX;
    this.doc.y = this.doc.page.margins.top;
  }

  section(title: string) {
    this.ensure(36);
    if (this.doc.y > this.doc.page.margins.top + 4) this.doc.y += 12;
    this.doc.font("Helvetica-Bold").fontSize(8).fillColor(pdfColors.maroon);
    this.place(title.toUpperCase(), this.left, this.doc.y, {
      width: this.contentWidth,
      characterSpacing: 1.05,
    });
    const ruleY = this.doc.y + 12;
    this.doc
      .moveTo(this.left, ruleY)
      .lineTo(this.left + 26, ruleY)
      .strokeColor(pdfColors.gold)
      .lineWidth(1.15)
      .stroke();
    this.doc.y = ruleY + 8;
    this.doc.fillColor(pdfColors.ink);
  }

  prose(title: string, body: string | null | undefined) {
    const value = pdfText(body);
    if (!value) return;
    this.section(title);
    this.paragraph(value);
  }

  paragraph(body: string) {
    const value = body.replace(/\r\n/g, "\n").trim();
    if (!value) return;
    this.doc.font("Helvetica").fontSize(9.5).fillColor(pdfColors.ink);
    const lineH = Math.max(12, this.doc.currentLineHeight(true) + 1);
    for (const line of this.wrap(value, this.contentWidth)) {
      if (!line) {
        this.doc.y += 4;
        continue;
      }
      this.ensure(lineH);
      this.place(line, this.left, this.doc.y, { width: this.contentWidth });
      this.doc.y += lineH;
    }
  }

  private measureFields(fields: PdfField[], width: number) {
    this.doc.font("Helvetica").fontSize(9.5);
    let height = 14;
    for (const field of fields) {
      const lines = this.wrap(field.value, width).filter(Boolean);
      height += 11 + Math.max(1, lines.length) * 12 + 5;
    }
    return height;
  }

  private drawFields(title: string, fields: PdfField[], x: number, y: number, width: number) {
    this.doc.font("Helvetica-Bold").fontSize(8).fillColor(pdfColors.maroon);
    this.place(title.toUpperCase(), x, y, { width, characterSpacing: 1.05 });
    let cursor = y + 16;
    for (const field of fields) {
      this.doc.font("Helvetica").fontSize(7.5).fillColor(pdfColors.muted);
      this.place(field.label.toUpperCase(), x, cursor, { width, characterSpacing: 0.55 });
      cursor += 10;
      this.doc.font("Helvetica").fontSize(9.5).fillColor(pdfColors.ink);
      for (const line of this.wrap(field.value, width).filter(Boolean)) {
        this.place(line, x, cursor, { width });
        cursor += 12;
      }
      cursor += 5;
    }
    return cursor;
  }

  /** Client and project columns. A missing side is omitted rather than left blank. */
  parties(primary: { title: string; fields: PdfField[] } | null, secondary: { title: string; fields: PdfField[] } | null) {
    const leftFields = primary?.fields.filter((field) => field.value) ?? [];
    const rightFields = secondary?.fields.filter((field) => field.value) ?? [];
    if (!leftFields.length && !rightFields.length) return;

    if (!rightFields.length && primary) {
      this.stackedParties(primary.title, leftFields);
      return;
    }
    if (!leftFields.length && secondary) {
      this.stackedParties(secondary.title, rightFields);
      return;
    }
    if (!primary || !secondary) return;

    const gap = 22;
    const colW = (this.contentWidth - gap) / 2;
    const height = Math.max(this.measureFields(leftFields, colW), this.measureFields(rightFields, colW));
    this.ensure(Math.min(height, this.bodyHeight() - 8));
    const y = this.doc.y;
    const bottomL = this.drawFields(primary.title, leftFields, this.left, y, colW);
    const bottomR = this.drawFields(secondary.title, rightFields, this.left + colW + gap, y, colW);
    this.doc.y = Math.max(bottomL, bottomR) + 2;
  }

  private stackedParties(title: string, fields: PdfField[]) {
    const height = this.measureFields(fields, this.contentWidth);
    this.ensure(Math.min(height, this.bodyHeight() - 8));
    this.doc.y = this.drawFields(title, fields, this.left, this.doc.y, this.contentWidth) + 2;
  }

  items(rows: PdfItem[]) {
    const printable = rows.filter((row) => pdfText(row.description) || pdfText(row.amount));
    if (!printable.length) return;

    const cols = [
      { label: "DESCRIPTION", width: this.contentWidth * 0.5, align: "left" as const },
      { label: "QTY", width: this.contentWidth * 0.12, align: "center" as const },
      { label: "UNIT PRICE", width: this.contentWidth * 0.19, align: "right" as const },
      { label: "AMOUNT", width: this.contentWidth * 0.19, align: "right" as const },
    ];
    const headerH = 18;

    const drawHeader = () => {
      this.ensure(headerH + 16);
      const y = this.doc.y;
      this.doc.save();
      this.doc.rect(this.left, y, this.contentWidth, headerH).fill(pdfColors.maroon);
      this.doc.restore();
      this.doc.font("Helvetica-Bold").fontSize(7.5).fillColor(pdfColors.soft);
      let x = this.left;
      for (const col of cols) {
        const pad = col.align === "left" ? 6 : 4;
        this.place(col.label, x + (col.align === "left" ? 6 : 0), y + 5, {
          width: col.width - pad,
          align: col.align,
          characterSpacing: 0.45,
        });
        x += col.width;
      }
      this.doc.y = y + headerH;
      this.doc.fillColor(pdfColors.ink);
    };

    drawHeader();

    printable.forEach((row, index) => {
      this.doc.font("Helvetica").fontSize(9).fillColor(pdfColors.ink);
      const descWidth = cols[0].width - 12;
      const lines = this.wrap(pdfText(row.description) || "Item", descWidth).filter(Boolean);
      const lineH = 12;
      const wholeH = lines.length * lineH + 8;
      if (wholeH < this.bodyHeight() - headerH && this.doc.y + wholeH > this.maxY()) {
        this.doc.addPage();
        drawHeader();
      }
      let offset = 0;
      let sliceIndex = 0;
      while (offset < lines.length) {
        const room = this.maxY() - this.doc.y;
        let fit = Math.floor((room - 8) / lineH);
        if (fit < 1) {
          this.doc.addPage();
          drawHeader();
          continue;
        }
        fit = Math.min(fit, lines.length - offset);
        const slice = lines.slice(offset, offset + fit);
        const rowH = slice.length * lineH + 8;
        const y = this.doc.y;
        if (index % 2 === 0) {
          this.doc.save();
          this.doc.rect(this.left, y, this.contentWidth, rowH).fill(pdfColors.zebra);
          this.doc.restore();
        }
        this.doc.font("Helvetica").fontSize(9).fillColor(pdfColors.ink);
        slice.forEach((line, lineIndex) => {
          this.place(line, this.left + 6, y + 4 + lineIndex * lineH, { width: descWidth });
        });
        if (sliceIndex === 0) {
          const cells = [
            { text: row.quantity, width: cols[1].width, align: "center" as const },
            { text: row.unitPrice, width: cols[2].width, align: "right" as const },
            { text: row.amount, width: cols[3].width, align: "right" as const },
          ];
          let x = this.left + cols[0].width;
          for (const cell of cells) {
            this.place(cell.text, x, y + 4, { width: cell.width - 6, align: cell.align });
            x += cell.width;
          }
        }
        this.doc.y = y + rowH;
        offset += fit;
        sliceIndex += 1;
        if (offset < lines.length) {
          this.doc.addPage();
          drawHeader();
        }
      }
      this.doc
        .moveTo(this.left, this.doc.y)
        .lineTo(this.right, this.doc.y)
        .strokeColor(pdfColors.line)
        .lineWidth(0.4)
        .stroke();
    });
  }

  summary(rows: PdfSummaryRow[]) {
    const visible = rows.filter((row) => pdfText(row.label) && pdfText(row.value));
    if (!visible.length) return;
    const rowH = 16;
    const blockH = visible.length * rowH + 8;
    if (blockH < this.bodyHeight() - 8) this.ensure(blockH);
    this.doc.y += 8;
    for (const row of visible) {
      this.ensure(rowH);
      const y = this.doc.y;
      if (row.strong) {
        this.doc.save();
        this.doc.rect(this.left + this.contentWidth * 0.38, y - 3, this.contentWidth * 0.62, rowH).fill(pdfColors.soft);
        this.doc.restore();
      }
      this.doc.font(row.strong ? "Helvetica-Bold" : "Helvetica").fontSize(row.strong ? 10.5 : 9.5);
      this.doc.fillColor(row.strong ? pdfColors.maroon : pdfColors.ink);
      this.place(row.label, this.left + this.contentWidth * 0.38, y, {
        width: this.contentWidth * 0.3,
        align: "right",
      });
      this.place(row.value, this.left + this.contentWidth * 0.68, y, {
        width: this.contentWidth * 0.32 - 2,
        align: "right",
      });
      this.doc.y = y + rowH;
    }
  }

  signatures() {
    const blockH = 52;
    this.ensure(blockH);
    this.doc.y += 16;
    const y = this.doc.y + 22;
    this.doc
      .moveTo(this.left, y)
      .lineTo(this.left + 180, y)
      .strokeColor(pdfColors.line)
      .lineWidth(0.8)
      .stroke();
    this.doc
      .moveTo(this.right - 180, y)
      .lineTo(this.right, y)
      .strokeColor(pdfColors.line)
      .lineWidth(0.8)
      .stroke();
    this.doc.font("Helvetica").fontSize(8).fillColor(pdfColors.muted);
    this.place("Client acceptance", this.left, y + 6, { width: 180 });
    this.place(siteConfig.name, this.right - 180, y + 6, { width: 180, align: "right" });
    this.doc.y = y + 22;
  }

  /**
   * Page numbers sit inside the bottom margin. A fixed text height keeps
   * PDFKit from treating that draw as overflow and adding an empty page.
   */
  private paintFooter(pageNumber: number, pageCount: number) {
    const savedX = this.doc.x;
    const savedY = this.doc.y;
    const savedBottom = this.doc.page.margins.bottom;
    this.doc.page.margins.bottom = 0;
    const lineY = this.doc.page.height - 40;
    this.doc
      .moveTo(this.left, lineY)
      .lineTo(this.right, lineY)
      .strokeColor(pdfColors.line)
      .lineWidth(0.6)
      .stroke();
    this.doc.font("Helvetica").fontSize(8).fillColor(pdfColors.muted);
    this.place(`${siteConfig.name}   ·   ${pdfWebsiteLabel()}   ·   ${STUDIO_EMAIL}`, this.left, lineY + 10, {
      width: this.contentWidth * 0.72,
    });
    this.place(`Page ${pageNumber} of ${pageCount}`, this.left, lineY + 10, {
      width: this.contentWidth,
      align: "right",
    });
    this.doc.page.margins.bottom = savedBottom;
    this.doc.x = savedX;
    this.doc.y = savedY;
  }

  async finish() {
    const range = this.doc.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
      this.doc.switchToPage(range.start + i);
      this.paintFooter(i + 1, range.count);
    }
    const finished = new Promise<void>((resolve, reject) => {
      this.doc.on("end", () => resolve());
      this.doc.on("error", reject);
    });
    this.doc.end();
    await finished;
    return Buffer.concat(this.chunks);
  }
}
