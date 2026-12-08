import "server-only";
import PDFDocument from "pdfkit";
import { siteConfig } from "@/lib/site";
import {
  loadMark,
  pdfText,
  pdfWebsiteLabel,
  STUDIO_EMAIL,
  type PdfField,
  type PdfItem,
} from "@/server/pdf/helacode-pdf";

const STUDIO_PHONE = "+94 70 600 20 99";

const C = {
  maroon: "#7A1F3D",
  charcoal: "#161418",
  amber: "#F5A623",
  warm: "#FFF8F0",
  line: "#EADFD3",
  muted: "#6F656B",
  faint: "#857A80",
  green: "#1F7A4D",
  red: "#B3261E",
} as const;

export type DocumentStatusTone = "neutral" | "pending" | "success" | "danger";

const STATUS_COLORS: Record<DocumentStatusTone, string> = {
  neutral: C.muted,
  pending: C.amber,
  success: C.green,
  danger: C.red,
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MX = 40;
const CW = PAGE_W - MX * 2;
const CONT_TOP = 56;
const LIMIT = PAGE_H - 74;
const FOOT_LINE = PAGE_H - 50;

type Density = {
  body: number;
  lead: number;
  gap: number;
  head: number;
  rowPad: number;
  tagH: number;
  tagGap: number;
};

/** Tried in order; the first that fits on one A4 page wins. Body text never drops below 8pt. */
const DENSITIES: Density[] = [
  { body: 9, lead: 12.5, gap: 16, head: 24, rowPad: 6, tagH: 20, tagGap: 6 },
  { body: 9, lead: 12, gap: 11, head: 22, rowPad: 5, tagH: 18, tagGap: 5 },
  { body: 8.5, lead: 11.5, gap: 12, head: 22, rowPad: 4.5, tagH: 18, tagGap: 5 },
  { body: 8.5, lead: 11, gap: 10, head: 21, rowPad: 4, tagH: 17, tagGap: 4 },
  { body: 8, lead: 10.5, gap: 9, head: 20, rowPad: 3.5, tagH: 16, tagGap: 4 },
];

export type DocumentTotalRow = { label: string; value: string; kind?: "total" | "balance" };

export type DocumentPaymentRow = { date: string; method: string; reference: string; amount: string };

export type DocumentLayoutModel = {
  kind: "QUOTATION" | "INVOICE";
  title: string;
  subject: string;
  number: string;
  /** Lines under the number, e.g. "Date: 09 Oct 2026". Blank entries are skipped. */
  meta: string[];
  status: string;
  /** Colour of the status word. Defaults to amber ("pending"). */
  statusTone?: DocumentStatusTone;
  /** Large faint diagonal word on every page, e.g. DRAFT or CANCELLED. */
  watermark?: string;
  panels: { title: string; fields: PdfField[] }[];
  summaryTitle: string;
  summary: string[];
  /** Each group becomes its own headed block of rounded tags. */
  tags: { label: string; raw: string }[];
  items: PdfItem[];
  totals: DocumentTotalRow[];
  payments: DocumentPaymentRow[];
  details: { title: string; body: string }[];
  closing: string;
  footerNote: string;
};

/** Short comma/line separated lists become tags. Anything sentence-like stays prose. */
export function parseTags(raw: string): string[] | null {
  const value = pdfText(raw);
  if (!value) return [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of value.split(/[\n,;•|]+/)) {
    const tag = part.replace(/^\s*(?:[-*•·]|\d+[.)])\s*/, "").trim();
    if (!tag || /^(n\/a|na|—|-)$/i.test(tag)) continue;
    if (tag.length > 64) return null;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags.slice(0, 40);
}

class DocumentRenderer {
  readonly doc: PDFKit.PDFDocument;
  private readonly chunks: Buffer[] = [];
  private readonly mark: Buffer | null = loadMark();
  private y = 0;
  private pageCount = 1;

  constructor(
    private readonly m: DocumentLayoutModel,
    private readonly d: Density,
  ) {
    this.doc = new PDFDocument({
      size: "A4",
      bufferPages: true,
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      info: {
        Title: m.title,
        Author: siteConfig.name,
        Subject: m.subject,
        Creator: siteConfig.name,
      },
    });
    this.doc.on("data", (chunk: Buffer) => this.chunks.push(chunk));
  }

  private font(bold: boolean, size: number, color: string) {
    this.doc.font(bold ? "Helvetica-Bold" : "Helvetica").fontSize(size).fillColor(color);
  }

  private put(
    text: string,
    x: number,
    y: number,
    opts: { width?: number; align?: "left" | "center" | "right"; spacing?: number } = {},
  ) {
    this.doc.text(text, x, y, {
      lineBreak: false,
      width: opts.width,
      align: opts.align,
      characterSpacing: opts.spacing,
    });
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
      for (const word of words) {
        const trial = line ? `${line} ${word}` : word;
        if (this.doc.widthOfString(trial) <= width) {
          line = trial;
          continue;
        }
        if (line) lines.push(line);
        if (this.doc.widthOfString(word) <= width) {
          line = word;
          continue;
        }
        let chunk = "";
        for (const char of word) {
          if (this.doc.widthOfString(chunk + char) > width && chunk) {
            lines.push(chunk);
            chunk = char;
          } else {
            chunk += char;
          }
        }
        line = chunk;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  /** Wraps body copy and drops stacked blank lines so spacing stays even. */
  private bodyLines(text: string, width: number) {
    this.font(false, this.d.body, C.charcoal);
    const out: string[] = [];
    for (const line of this.wrap(text, width)) {
      if (!line && (!out.length || !out[out.length - 1])) continue;
      out.push(line);
    }
    while (out.length && !out[out.length - 1]) out.pop();
    return out;
  }

  private need(height: number) {
    if (this.y + height > LIMIT) this.newPage();
  }

  private newPage() {
    this.doc.addPage();
    this.pageCount += 1;
    this.font(true, 9, C.charcoal);
    this.put("Hela", MX, 24);
    const helaW = this.doc.widthOfString("Hela");
    this.font(true, 9, C.maroon);
    this.put("Code", MX + helaW, 24);
    this.font(true, 8, C.maroon);
    this.put(`${this.m.kind}   ·   ${this.m.number}`, MX, 24.5, { width: CW, align: "right", spacing: 0.8 });
    this.rule(40, C.maroon, 0.8);
    this.y = CONT_TOP;
  }

  private rule(y: number, color: string = C.line, width = 0.6, fromX = MX) {
    this.doc.save();
    this.doc.moveTo(fromX, y).lineTo(MX + CW, y).strokeColor(color).lineWidth(width).stroke();
    this.doc.restore();
  }

  private header() {
    const { m } = this;
    const top = 30;
    const logoH = 86;
    let drawn = false;
    if (this.mark) {
      try {
        const ratio = this.mark.readUInt32BE(16) / this.mark.readUInt32BE(20);
        this.doc.image(this.mark, MX, top - 4, { height: logoH, width: logoH * ratio });
        drawn = true;
      } catch {
        drawn = false;
      }
    }
    if (!drawn) {
      this.font(true, 25, C.charcoal);
      this.put("Hela", MX, top + 3);
      const helaW = this.doc.widthOfString("Hela");
      this.font(true, 25, C.maroon);
      this.put("Code", MX + helaW, top + 3);
    }

    const blockW = 176;
    const bx = MX + CW - blockW;
    const tx = bx + 15;
    const tw = MX + CW - tx;
    let y = top - 2;
    this.font(true, 17, C.maroon);
    this.put(m.kind, tx, y, { width: tw, spacing: 2.2 });
    y += 24;
    this.font(false, 12, C.charcoal);
    this.put(m.number, tx, y, { width: tw });
    y += 19;
    this.font(false, 8.5, C.charcoal);
    for (const line of m.meta.filter(Boolean)) {
      this.put(line, tx, y, { width: tw });
      y += 12.5;
    }
    const status = pdfText(m.status);
    if (status) {
      this.font(false, 8.5, C.charcoal);
      this.put("Status: ", tx, y);
      const labelW = this.doc.widthOfString("Status: ");
      this.font(true, 8.5, STATUS_COLORS[m.statusTone ?? "pending"]);
      this.put(status, tx + labelW, y, { width: tw - labelW });
      y += 12.5;
    }
    const blockBottom = y;
    this.doc.save();
    this.doc.moveTo(bx, top - 2).lineTo(bx, blockBottom - 2).strokeColor(C.maroon).lineWidth(1.2).stroke();
    this.doc.restore();

    const ruleY = Math.max(top - 4 + logoH, blockBottom) + 12;
    this.rule(ruleY, C.maroon, 1);
    this.y = ruleY + 20;
  }

  /** Maroon caps title with a short amber underline, as in the reference. */
  private heading(title: string, x: number, y: number) {
    this.font(true, 9, C.maroon);
    this.put(title.toUpperCase(), x, y, { spacing: 1.4 });
    this.doc.save();
    this.doc.rect(x, y + 14, 22, 1.8).fill(C.amber);
    this.doc.restore();
  }

  private section(title: string, minContent = 30) {
    if (this.y > CONT_TOP + 2) this.y += this.d.gap;
    this.need(this.d.head + minContent);
    this.heading(title, MX, this.y);
    this.y += this.d.head;
  }

  private paragraph(lines: string[], x: number, width: number) {
    for (const line of lines) {
      if (!line) {
        this.y += 4;
        continue;
      }
      this.need(this.d.lead);
      this.font(false, this.d.body, C.charcoal);
      this.put(line, x, this.y, { width });
      this.y += this.d.lead;
    }
  }

  private details() {
    const cols = this.m.panels.filter((col) => col.fields.length).slice(0, 2);
    if (!cols.length) return;

    const gutter = 28;
    const colW = (CW - gutter * (cols.length - 1)) / cols.length;
    const labelW = 62;
    const valueW = colW - labelW;

    this.font(false, this.d.body, C.charcoal);
    const measured = cols.map((col) =>
      col.fields.map((field) => ({
        label: field.label,
        lines: this.wrap(field.value, valueW).filter(Boolean),
      })),
    );
    const heights = measured.map((rows) =>
      rows.reduce((sum, row) => sum + Math.max(1, row.lines.length) * this.d.lead + 3, 0),
    );
    const height = this.d.head + Math.max(...heights);
    this.need(height);

    const top = this.y;
    cols.forEach((col, index) => {
      const x = MX + index * (colW + gutter);
      this.heading(col.title, x, top);
      let cursor = top + this.d.head;
      measured[index].forEach((row) => {
        this.font(false, 6.8, C.charcoal);
        this.put(row.label.toUpperCase(), x, cursor + 1.8, { width: labelW - 6, spacing: 1.1 });
        this.font(false, this.d.body, C.charcoal);
        const lines = row.lines.length ? row.lines : [""];
        lines.forEach((line, lineIndex) => {
          this.put(line, x + labelW, cursor + lineIndex * this.d.lead, { width: valueW });
        });
        cursor += Math.max(1, lines.length) * this.d.lead + 3;
      });
    });
    this.y = top + height;
  }

  private summary() {
    const paragraphs = this.m.summary.map((p) => pdfText(p)).filter(Boolean);
    if (!paragraphs.length) return;
    this.section(this.m.summaryTitle, this.d.lead * 2);
    paragraphs.forEach((text, index) => {
      if (index > 0) this.y += 3;
      this.paragraph(this.bodyLines(text, CW), MX, CW);
    });
  }

  private tagFlow(tags: string[]) {
    const { tagH, tagGap } = this.d;
    let x = MX;
    this.need(tagH);
    let rowY = this.y;
    for (const tag of tags) {
      this.font(false, 8, C.charcoal);
      const w = this.doc.widthOfString(tag, { characterSpacing: 0.3 }) + 28;
      if (x + w > MX + CW && x > MX) {
        x = MX;
        this.y = rowY + tagH + tagGap;
        this.need(tagH);
        rowY = this.y;
      }
      this.doc.save();
      this.doc.roundedRect(x, rowY, w, tagH, tagH / 2).fill(C.warm);
      this.doc.restore();
      this.font(false, 8, C.charcoal);
      this.put(tag, x, rowY + (tagH - 8) / 2 + 0.7, { width: w, align: "center", spacing: 0.3 });
      x += w + tagGap + 2;
    }
    this.y = rowY + tagH;
  }

  private tagsSections() {
    const groups = this.m.tags
      .map((group) => ({ ...group, tags: parseTags(group.raw) }))
      .filter((group) => group.tags === null || group.tags.length);
    for (const group of groups) {
      this.section(group.label, this.d.tagH);
      if (group.tags === null) {
        this.paragraph(this.bodyLines(pdfText(group.raw), CW), MX, CW);
      } else {
        this.tagFlow(group.tags);
      }
    }
  }

  private pricing() {
    const rows = this.m.items.filter((row) => pdfText(row.description) || pdfText(row.amount));
    if (!rows.length) return;

    const cols = [
      { label: "DESCRIPTION", w: CW * 0.5, align: "left" as const },
      { label: "QTY", w: CW * 0.1, align: "center" as const },
      { label: "UNIT PRICE", w: CW * 0.2, align: "right" as const },
      { label: "AMOUNT", w: CW * 0.2, align: "right" as const },
    ];
    const headH = 22;
    const padX = 10;

    const drawHead = () => {
      this.need(headH + this.d.lead + this.d.rowPad * 2);
      this.doc.save();
      this.doc.roundedRect(MX, this.y, CW, headH, 4).fill(C.maroon);
      this.doc.restore();
      this.font(true, 7.5, C.warm);
      let x = MX;
      for (const col of cols) {
        this.put(col.label, x + (col.align === "left" ? padX : 0), this.y + 7.5, {
          width: col.w - padX,
          align: col.align,
          spacing: 0.9,
        });
        x += col.w;
      }
      this.y += headH;
    };

    if (this.y > CONT_TOP + 2) this.y += this.d.gap;
    this.need(headH + this.d.lead + this.d.rowPad * 2 + 4);
    drawHead();

    rows.forEach((row, index) => {
      this.font(false, this.d.body, C.charcoal);
      let lines = this.wrap(pdfText(row.description) || "Item", cols[0].w - padX * 2).filter(Boolean);
      if (lines.length > 10) lines = [...lines.slice(0, 9), `${lines[9].slice(0, -1)}…`];
      const rowH = lines.length * this.d.lead + this.d.rowPad * 2;
      const keepWithTotals = index === rows.length - 1 ? this.totalsHeight() : 0;
      if (this.y + rowH + keepWithTotals > LIMIT) {
        this.newPage();
        drawHead();
      }
      const top = this.y;
      if (index % 2 === 1) {
        this.doc.save();
        this.doc.rect(MX, top, CW, rowH).fill(C.warm);
        this.doc.restore();
      }
      this.font(false, this.d.body, C.charcoal);
      lines.forEach((line, i) => {
        this.put(line, MX + padX, top + this.d.rowPad + i * this.d.lead, { width: cols[0].w - padX * 2 });
      });
      const cells = [row.quantity, row.unitPrice, row.amount];
      let x = MX + cols[0].w;
      cells.forEach((cell, i) => {
        const col = cols[i + 1];
        this.font(i === 2, this.d.body, C.charcoal);
        this.put(cell, x, top + this.d.rowPad, {
          width: col.w - (col.align === "center" ? 0 : padX),
          align: col.align,
        });
        x += col.w;
      });
      this.y = top + rowH;
      this.rule(this.y);
    });
  }

  private totalsRows() {
    return this.m.totals.filter((row) => pdfText(row.label) && pdfText(row.value));
  }

  private totalsHeight() {
    const rowH = this.d.lead + 4;
    return this.totalsRows().reduce((sum, row) => sum + (row.kind ? 28 + 4 : rowH), 0) + 10;
  }

  private totals() {
    const rows = this.totalsRows();
    if (!rows.length) return;
    const boxW = 268;
    const x = MX + CW - boxW;
    const pad = 12;
    const rowH = this.d.lead + 4;
    const bandH = 28;
    this.need(this.totalsHeight());
    this.y += 10;

    for (const row of rows) {
      if (row.kind) {
        this.doc.save();
        if (row.kind === "balance") {
          this.doc.roundedRect(x, this.y, boxW, bandH, 3).fillAndStroke(C.warm, C.amber);
        } else {
          this.doc.roundedRect(x, this.y, boxW, bandH, 3).fill(C.warm);
        }
        this.doc.restore();
        this.font(true, 11.5, C.maroon);
        this.put(row.label.toUpperCase(), x + pad + 4, this.y + 8.5, { width: boxW * 0.5, spacing: 0.5 });
        this.put(row.value, x, this.y + 8.5, { width: boxW - pad - 4, align: "right" });
        this.y += bandH + 4;
      } else {
        this.font(false, this.d.body, C.charcoal);
        this.put(row.label, x + pad + 4, this.y + 1, { width: boxW * 0.6 });
        this.put(row.value, x, this.y + 1, { width: boxW - pad - 4, align: "right" });
        this.y += rowH;
      }
    }
  }

  private payments() {
    const rows = this.m.payments;
    if (!rows.length) return;
    const cols = [
      { label: "DATE", w: CW * 0.2, align: "left" as const },
      { label: "METHOD", w: CW * 0.25, align: "left" as const },
      { label: "REFERENCE", w: CW * 0.3, align: "left" as const },
      { label: "AMOUNT", w: CW * 0.25, align: "right" as const },
    ];
    const headH = 18;
    const padX = 10;
    const rowH = this.d.lead + this.d.rowPad;

    const drawHead = () => {
      this.need(headH + rowH);
      this.doc.save();
      this.doc.roundedRect(MX, this.y, CW, headH, 4).fill(C.warm);
      this.doc.restore();
      this.font(true, 7, C.maroon);
      let x = MX;
      for (const col of cols) {
        this.put(col.label, x + padX, this.y + 6, { width: col.w - padX * 2, align: col.align, spacing: 0.9 });
        x += col.w;
      }
      this.y += headH;
    };

    this.section("Payment details", headH + rowH);
    drawHead();
    for (const row of rows) {
      this.font(false, this.d.body, C.charcoal);
      const ref = this.wrap(row.reference, cols[2].w - padX * 2).filter(Boolean);
      const lines = Math.max(1, ref.length);
      const h = lines * this.d.lead + this.d.rowPad;
      if (this.y + h > LIMIT) {
        this.newPage();
        drawHead();
      }
      const top = this.y + this.d.rowPad / 2;
      const cells = [row.date, row.method, ref[0] ?? "", row.amount];
      let x = MX;
      cells.forEach((cell, i) => {
        this.font(i === 3, this.d.body, C.charcoal);
        this.put(cell, x + padX, top, { width: cols[i].w - padX * 2, align: cols[i].align });
        x += cols[i].w;
      });
      ref.slice(1).forEach((line, i) => {
        this.font(false, this.d.body, C.charcoal);
        this.put(line, MX + cols[0].w + cols[1].w + padX, top + (i + 1) * this.d.lead, {
          width: cols[2].w - padX * 2,
        });
      });
      this.y += h;
      this.rule(this.y);
    }
  }

  /** Two-column terms. Rows move to a new page whole; only an oversized row is split. */
  private terms() {
    const cards = this.m.details
      .map((card) => ({ title: card.title, body: pdfText(card.body) }))
      .filter((card) => card.body);
    if (!cards.length) return;

    const gutter = 28;
    const half = (CW - gutter) / 2;
    const titleH = this.d.head;

    for (let i = 0; i < cards.length; i += 2) {
      const pair = cards.slice(i, i + 2);
      const width = pair.length === 1 ? CW : half;
      let rest = pair.map((card) => ({ title: card.title, lines: this.bodyLines(card.body, width) }));
      let first = true;
      this.y += this.d.gap - (i === 0 ? 0 : 4);
      if (this.y < CONT_TOP + 4) this.y = CONT_TOP;
      while (rest.some((card) => card.lines.length)) {
        const tallest = Math.max(...rest.map((card) => card.lines.length));
        const head = first ? titleH : 0;
        const fullH = head + tallest * this.d.lead;
        const room = LIMIT - this.y;
        let take = tallest;
        if (fullH > room) {
          if (first && fullH <= LIMIT - CONT_TOP) {
            this.newPage();
            continue;
          }
          take = Math.floor((room - head) / this.d.lead);
          if (take < 2) {
            this.newPage();
            continue;
          }
        }
        const top = this.y;
        rest.forEach((card, index) => {
          const x = MX + index * (half + gutter);
          if (first) this.heading(card.title, x, top);
          this.font(false, this.d.body, C.charcoal);
          card.lines.slice(0, take).forEach((line, lineIndex) => {
            if (line) this.put(line, x, top + head + lineIndex * this.d.lead, { width });
          });
        });
        this.y = top + head + take * this.d.lead;
        rest = rest.map((card) => ({ ...card, lines: card.lines.slice(take) }));
        first = false;
        if (rest.some((card) => card.lines.length)) this.newPage();
      }
    }
  }

  /** Short acceptance or status line in a warm bar. */
  private closing() {
    const text = pdfText(this.m.closing);
    if (!text) return;
    const size = Math.min(this.d.body, 8);
    this.font(false, size, C.muted);
    const lines = this.wrap(text, CW - 28);
    const lead = size + 3.5;
    const h = lines.length * lead + 12;
    this.need(h + this.d.gap);
    this.y += this.d.gap;
    this.doc.save();
    this.doc.roundedRect(MX, this.y, CW, h, 5).fill(C.warm);
    this.doc.restore();
    this.font(false, size, C.muted);
    lines.forEach((line, i) => {
      this.put(line, MX + 14, this.y + 6.5 + i * lead, { width: CW - 28, align: "center" });
    });
    this.y += h;
  }

  private iconGlobe(x: number, y: number) {
    this.doc.save();
    this.doc.strokeColor(C.maroon).lineWidth(0.8);
    this.doc.circle(x + 5, y + 5, 4.6).stroke();
    this.doc.ellipse(x + 5, y + 5, 2, 4.6).stroke();
    this.doc.moveTo(x + 0.4, y + 5).lineTo(x + 9.6, y + 5).stroke();
    this.doc.restore();
  }

  private iconMail(x: number, y: number) {
    this.doc.save();
    this.doc.strokeColor(C.maroon).lineWidth(0.8);
    this.doc.roundedRect(x, y + 1.5, 10, 7.5, 1).stroke();
    this.doc.moveTo(x + 0.4, y + 2).lineTo(x + 5, y + 6).lineTo(x + 9.6, y + 2).stroke();
    this.doc.restore();
  }

  private iconPhone(x: number, y: number) {
    this.doc.save();
    this.doc.strokeColor(C.maroon).lineWidth(0.8);
    this.doc.roundedRect(x + 2.2, y, 5.6, 10, 1.2).stroke();
    this.doc.moveTo(x + 4, y + 8.2).lineTo(x + 6, y + 8.2).stroke();
    this.doc.restore();
  }

  private footers() {
    const range = this.doc.bufferedPageRange();
    const items = [
      { icon: (x: number, y: number) => this.iconGlobe(x, y), text: pdfWebsiteLabel() },
      { icon: (x: number, y: number) => this.iconMail(x, y), text: STUDIO_EMAIL },
      { icon: (x: number, y: number) => this.iconPhone(x, y), text: STUDIO_PHONE },
    ];
    for (let i = 0; i < range.count; i += 1) {
      this.doc.switchToPage(range.start + i);
      this.rule(FOOT_LINE, C.maroon, 0.8);
      const textY = FOOT_LINE + 11;
      let x = MX;
      for (const item of items) {
        item.icon(x, textY - 1.5);
        this.font(false, 8, C.charcoal);
        this.put(item.text, x + 16, textY);
        x += 16 + this.doc.widthOfString(item.text) + 26;
      }
      const pageLabel = `Page ${i + 1} of ${range.count}`;
      this.font(false, 8, C.charcoal);
      const pageW = this.doc.widthOfString(pageLabel);
      this.put(pageLabel, MX + CW - pageW, textY);
      this.doc.save();
      this.doc
        .moveTo(MX + CW - pageW - 14, textY - 3)
        .lineTo(MX + CW - pageW - 14, textY + 10)
        .strokeColor(C.maroon)
        .lineWidth(0.9)
        .stroke();
      this.doc.restore();
      this.font(false, 6.8, C.faint);
      this.put(this.m.footerNote, MX, FOOT_LINE - 13, { width: CW, align: "center" });
    }
  }

  /** Drawn last, under nothing important: low opacity so every figure stays readable. */
  private watermarks() {
    const text = pdfText(this.m.watermark).toUpperCase();
    if (!text) return;
    const range = this.doc.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
      this.doc.switchToPage(range.start + i);
      this.doc.save();
      this.doc.fillOpacity(0.07);
      this.doc.rotate(-35, { origin: [PAGE_W / 2, PAGE_H / 2] });
      this.font(true, 96, this.m.statusTone === "danger" ? C.red : C.maroon);
      const w = this.doc.widthOfString(text, { characterSpacing: 6 });
      this.doc.text(text, PAGE_W / 2 - w / 2, PAGE_H / 2 - 48, { lineBreak: false, characterSpacing: 6 });
      this.doc.restore();
    }
  }

  async render(): Promise<{ buffer: Buffer; pages: number }> {
    this.header();
    this.details();
    this.summary();
    this.tagsSections();
    this.pricing();
    this.totals();
    this.payments();
    this.terms();
    this.closing();
    this.footers();
    this.watermarks();

    const done = new Promise<void>((resolve) => this.doc.on("end", () => resolve()));
    this.doc.end();
    await done;
    return { buffer: Buffer.concat(this.chunks), pages: this.pageCount };
  }
}

export async function renderDocumentPdf(model: DocumentLayoutModel): Promise<Buffer> {
  let best: { buffer: Buffer; pages: number } | null = null;
  for (const density of DENSITIES) {
    const result = await new DocumentRenderer(model, density).render();
    if (result.pages === 1) return result.buffer;
    if (!best || result.pages < best.pages) best = result;
  }
  return (best as { buffer: Buffer }).buffer;
}
