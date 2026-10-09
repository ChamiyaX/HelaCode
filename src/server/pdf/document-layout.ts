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
  faint: "#9A8F95",
  onDark: "#CFC5CB",
  tagBorder: "#F1D3A0",
} as const;

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MX = 40;
const CW = PAGE_W - MX * 2;
const HEADER_H = 96;
const CONT_TOP = 56;
const LIMIT = PAGE_H - 62;
const FOOT_LINE = PAGE_H - 48;

type Density = {
  body: number;
  lead: number;
  gap: number;
  rowPad: number;
  tagH: number;
  tagGap: number;
};

/** Tried in order; the first that fits on one A4 page wins. Body text never drops below 8pt. */
const DENSITIES: Density[] = [
  { body: 9, lead: 12.5, gap: 16, rowPad: 6, tagH: 18, tagGap: 5 },
  { body: 8.5, lead: 11.5, gap: 12, rowPad: 4.5, tagH: 17, tagGap: 4 },
  { body: 8, lead: 10.5, gap: 9, rowPad: 3.5, tagH: 16, tagGap: 4 },
];

export type DocumentTotalRow = { label: string; value: string; kind?: "total" | "balance" };

export type DocumentPaymentRow = { date: string; method: string; reference: string; amount: string };

export type DocumentLayoutModel = {
  kind: "QUOTATION" | "INVOICE";
  title: string;
  subject: string;
  number: string;
  /** Header lines under the number, e.g. "Issued 09 Oct 2026". Joined with a separator. */
  meta: string[];
  status: string;
  panels: { title: string; fields: PdfField[] }[];
  summaryTitle: string;
  summary: string[];
  tags: { label: string; raw: string }[];
  itemsTitle: string;
  items: PdfItem[];
  totals: DocumentTotalRow[];
  payments: DocumentPaymentRow[];
  detailsTitle: string;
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
    this.font(false, 8, C.muted);
    this.put(siteConfig.name, MX, 24, { width: CW * 0.5 });
    this.font(true, 8, C.maroon);
    this.put(`${this.m.kind}   ·   ${this.m.number}`, MX, 24, { width: CW, align: "right", spacing: 0.6 });
    this.doc.save();
    this.doc.moveTo(MX, 38).lineTo(MX + CW, 38).strokeColor(C.amber).lineWidth(0.9).stroke();
    this.doc.restore();
    this.y = CONT_TOP;
  }

  private rule(y: number, color: string = C.line, width = 0.6, fromX = MX) {
    this.doc.save();
    this.doc.moveTo(fromX, y).lineTo(MX + CW, y).strokeColor(color).lineWidth(width).stroke();
    this.doc.restore();
  }

  private header() {
    const { m } = this;
    this.doc.save();
    this.doc.rect(0, 0, PAGE_W, HEADER_H).fill(C.charcoal);
    this.doc.rect(0, HEADER_H, PAGE_W, 3).fill(C.maroon);
    this.doc.restore();

    let textX = MX;
    if (this.mark) {
      try {
        const height = 52;
        const width = Math.round(height * (220 / 150));
        this.doc.image(this.mark, MX, (HEADER_H - height) / 2, { height });
        textX = MX + width + 12;
      } catch {
        textX = MX;
      }
    }
    this.font(true, 17, C.warm);
    this.put(siteConfig.name, textX, 33, { width: 200 });
    this.font(false, 8, C.onDark);
    this.put(`${pdfWebsiteLabel()}   ·   ${STUDIO_EMAIL}`, textX, 55, { width: 260 });

    this.font(true, 8.5, C.amber);
    this.put(this.m.kind, MX, 17, { width: CW, align: "right", spacing: 2.2 });
    this.font(true, 17, C.warm);
    this.put(m.number, MX, 30, { width: CW, align: "right" });
    const dates = m.meta.filter(Boolean).join("   ·   ");
    if (dates) {
      this.font(false, 8.5, C.onDark);
      this.put(dates, MX, 55, { width: CW, align: "right" });
    }
    const status = pdfText(m.status).toUpperCase();
    if (status) {
      this.font(true, 7.5, C.charcoal);
      const pillW = this.doc.widthOfString(status, { characterSpacing: 1 }) + 20;
      const pillX = MX + CW - pillW;
      this.doc.save();
      this.doc.roundedRect(pillX, 70, pillW, 16, 8).fill(C.amber);
      this.doc.restore();
      this.font(true, 7.5, C.charcoal);
      this.put(status, pillX, 74.5, { width: pillW, align: "center", spacing: 1 });
    }
    this.y = HEADER_H + 3 + 22;
  }

  private heading(title: string, minContent = 30) {
    this.need(16 + minContent);
    this.doc.save();
    this.doc.rect(MX, this.y + 0.5, 3, 10).fill(C.amber);
    this.doc.restore();
    this.font(true, 8.5, C.maroon);
    const label = title.toUpperCase();
    this.put(label, MX + 10, this.y + 1.5, { spacing: 1.3 });
    const labelW = this.doc.widthOfString(label, { characterSpacing: 1.3 });
    this.rule(this.y + 6.5, C.line, 0.6, MX + 10 + labelW + 10);
    this.y += 18;
  }

  private section(title: string, minContent = 30) {
    if (this.y > CONT_TOP + 2) this.y += this.d.gap;
    this.heading(title, minContent);
  }

  private paragraph(lines: string[], x: number, width: number) {
    this.font(false, this.d.body, C.charcoal);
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

    const pad = 14;
    const gutter = 26;
    const labelW = 56;
    const colW = (CW - pad * 2 - gutter * (cols.length - 1)) / cols.length;
    const valueW = colW - labelW;

    this.font(false, this.d.body, C.charcoal);
    const measured = cols.map((col) =>
      col.fields.map((field) => ({
        label: field.label,
        lines: this.wrap(field.value, valueW).filter(Boolean),
      })),
    );
    const heights = measured.map((rows) =>
      rows.reduce((sum, row) => sum + Math.max(1, row.lines.length) * this.d.lead + 2, 0),
    );
    const panelH = pad + 16 + Math.max(...heights) + pad - 4;
    this.need(panelH);

    const top = this.y;
    this.doc.save();
    this.doc.roundedRect(MX, top, CW, panelH, 7).fillAndStroke(C.warm, C.line);
    this.doc.restore();

    cols.forEach((col, index) => {
      const x = MX + pad + index * (colW + gutter);
      this.font(true, 7.5, C.maroon);
      this.put(col.title.toUpperCase(), x, top + pad, { width: colW, spacing: 1.2 });
      let cursor = top + pad + 16;
      measured[index].forEach((row) => {
        this.font(false, 7.5, C.muted);
        this.put(row.label, x, cursor + 1, { width: labelW - 6 });
        this.font(false, this.d.body, C.charcoal);
        const lines = row.lines.length ? row.lines : [""];
        lines.forEach((line, lineIndex) => {
          this.put(line, x + labelW, cursor + lineIndex * this.d.lead, { width: valueW });
        });
        cursor += Math.max(1, lines.length) * this.d.lead + 2;
      });
      if (index > 0) {
        this.doc.save();
        this.doc
          .moveTo(x - gutter / 2, top + pad)
          .lineTo(x - gutter / 2, top + panelH - pad)
          .strokeColor(C.line)
          .lineWidth(0.6)
          .stroke();
        this.doc.restore();
      }
    });
    this.y = top + panelH;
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

  private tagGroup(label: string, tags: string[]) {
    const labelW = 86;
    const startX = MX + labelW;
    const { tagH, tagGap } = this.d;
    let x = startX;
    this.need(tagH);
    let rowY = this.y;
    this.font(true, 7.5, C.muted);
    this.put(label.toUpperCase(), MX, rowY + (tagH - 7.5) / 2 + 0.5, { width: labelW - 8, spacing: 0.8 });
    for (const tag of tags) {
      this.font(false, 8, C.charcoal);
      const w = this.doc.widthOfString(tag) + 18;
      if (x + w > MX + CW && x > startX) {
        x = startX;
        this.y = rowY + tagH + tagGap;
        this.need(tagH);
        rowY = this.y;
      }
      this.doc.save();
      this.doc.roundedRect(x, rowY, w, tagH, tagH / 2).fillAndStroke(C.warm, C.tagBorder);
      this.doc.restore();
      this.font(false, 8, C.charcoal);
      this.put(tag, x, rowY + (tagH - 8) / 2 + 0.6, { width: w, align: "center" });
      x += w + tagGap + 1;
    }
    this.y = rowY + tagH + tagGap + 2;
  }

  private tagsSection() {
    const groups = this.m.tags
      .map((group) => ({ ...group, tags: parseTags(group.raw) }))
      .filter((group) => group.tags === null || group.tags.length);
    if (!groups.length) return;

    this.section("Deliverables & features", this.d.tagH + 4);
    for (const group of groups) {
      if (group.tags === null) {
        this.font(true, 7.5, C.muted);
        this.need(this.d.lead * 2);
        this.put(group.label.toUpperCase(), MX, this.y, { spacing: 0.8 });
        this.y += 11;
        this.paragraph(this.bodyLines(pdfText(group.raw), CW), MX, CW);
        this.y += 3;
      } else {
        this.tagGroup(group.label, group.tags);
      }
    }
    this.y -= 2;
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
    const headH = 20;
    const padX = 8;

    const drawHead = () => {
      this.need(headH + this.d.lead + this.d.rowPad * 2);
      this.doc.save();
      this.doc.roundedRect(MX, this.y, CW, headH, 4).fill(C.maroon);
      this.doc.restore();
      this.font(true, 7.5, C.warm);
      let x = MX;
      for (const col of cols) {
        this.put(col.label, x + (col.align === "left" ? padX : 0), this.y + 6.5, {
          width: col.w - padX,
          align: col.align,
          spacing: 0.8,
        });
        x += col.w;
      }
      this.y += headH;
    };

    this.section(this.m.itemsTitle, headH + this.d.lead + this.d.rowPad * 2);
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
    const rowH = this.d.lead + 3.5;
    return this.totalsRows().reduce((sum, row) => sum + (row.kind === "total" ? 28 + 6 : rowH), 0) + 6;
  }

  private totals() {
    const rows = this.totalsRows();
    if (!rows.length) return;
    const boxW = 238;
    const x = MX + CW - boxW;
    const rowH = this.d.lead + 3.5;
    const totalH = 28;
    this.need(this.totalsHeight());
    this.y += 6;

    for (const row of rows) {
      if (row.kind === "total") {
        this.y += 2;
        this.doc.save();
        this.doc.roundedRect(x, this.y, boxW, totalH, 5).fill(C.maroon);
        this.doc.rect(x, this.y + 6, 3, totalH - 12).fill(C.amber);
        this.doc.restore();
        this.font(true, 10.5, C.warm);
        this.put(row.label, x + 14, this.y + 9, { width: boxW * 0.55 });
        this.font(true, 12, C.warm);
        this.put(row.value, x, this.y + 8.5, { width: boxW - 14, align: "right" });
        this.y += totalH + 4;
      } else if (row.kind === "balance") {
        this.y += 2;
        this.doc.save();
        this.doc.roundedRect(x, this.y, boxW, rowH + 8, 5).fillAndStroke(C.warm, C.amber);
        this.doc.restore();
        this.font(true, this.d.body + 0.5, C.maroon);
        this.put(row.label, x + 14, this.y + 5, { width: boxW * 0.55 });
        this.put(row.value, x, this.y + 5, { width: boxW - 14, align: "right" });
        this.y += rowH + 8 + 3;
      } else {
        this.font(false, this.d.body, C.muted);
        this.put(row.label, x + 14, this.y, { width: boxW * 0.55 });
        this.font(true, this.d.body, C.charcoal);
        this.put(row.value, x, this.y, { width: boxW - 14, align: "right" });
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
    const headH = 17;
    const padX = 8;
    const rowH = this.d.lead + this.d.rowPad;

    const drawHead = () => {
      this.need(headH + rowH);
      this.doc.save();
      this.doc.roundedRect(MX, this.y, CW, headH, 4).fillAndStroke(C.warm, C.line);
      this.doc.restore();
      this.font(true, 7, C.maroon);
      let x = MX;
      for (const col of cols) {
        this.put(col.label, x + padX, this.y + 5.5, { width: col.w - padX * 2, align: col.align, spacing: 0.8 });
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

    const gutter = 26;
    const half = (CW - gutter) / 2;
    const titleH = 14;
    const firstWidth = cards.length === 1 ? CW : half;
    const firstRow = cards.slice(0, 2).map((card) => this.bodyLines(card.body, firstWidth).length);
    const firstRowH = titleH + Math.max(...firstRow) * this.d.lead;
    this.section(this.m.detailsTitle, firstRowH <= LIMIT - CONT_TOP ? firstRowH : titleH + this.d.lead * 3);

    for (let i = 0; i < cards.length; i += 2) {
      const pair = cards.slice(i, i + 2);
      const width = pair.length === 1 ? CW : half;
      let rest = pair.map((card) => ({ title: card.title, lines: this.bodyLines(card.body, width) }));
      let first = true;
      if (i > 0) {
        this.y += 7;
        if (this.y < LIMIT) this.rule(this.y - 4);
      }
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
          if (first) {
            this.font(true, 8, C.maroon);
            this.put(card.title.toUpperCase(), x, top, { width: width, spacing: 0.9 });
          }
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

  private closing() {
    const text = pdfText(this.m.closing);
    if (!text) return;
    this.font(false, Math.min(this.d.body, 8) - 0.5, C.muted);
    const lines = this.wrap(text, CW);
    const lead = this.d.lead - 1.5;
    this.need(lines.length * lead + 14);
    this.y += 8;
    this.rule(this.y - 4);
    this.font(false, Math.min(this.d.body, 8) - 0.5, C.muted);
    lines.forEach((line) => {
      this.put(line, MX, this.y, { width: CW });
      this.y += lead;
    });
  }

  private footers() {
    const range = this.doc.bufferedPageRange();
    for (let i = 0; i < range.count; i += 1) {
      this.doc.switchToPage(range.start + i);
      this.rule(FOOT_LINE, C.line, 0.6);
      this.font(false, 7.5, C.muted);
      this.put(`${pdfWebsiteLabel()}   ·   ${STUDIO_EMAIL}   ·   ${STUDIO_PHONE}`, MX, FOOT_LINE + 8, {
        width: CW * 0.75,
      });
      this.put(`Page ${i + 1} of ${range.count}`, MX, FOOT_LINE + 8, { width: CW, align: "right" });
      this.font(false, 6.5, C.faint);
      this.put(this.m.footerNote, MX, FOOT_LINE + 21, { width: CW, align: "center" });
    }
  }

  async render(): Promise<{ buffer: Buffer; pages: number }> {
    this.header();
    this.details();
    this.summary();
    this.tagsSection();
    this.pricing();
    this.totals();
    this.payments();
    this.terms();
    this.closing();
    this.footers();

    const done = new Promise<void>((resolve) => this.doc.on("end", () => resolve()));
    this.doc.end();
    await done;
    return { buffer: Buffer.concat(this.chunks), pages: this.pageCount };
  }
}

export async function renderDocumentPdf(model: DocumentLayoutModel): Promise<Buffer> {
  let fallback: Buffer | null = null;
  for (const density of DENSITIES) {
    const { buffer, pages } = await new DocumentRenderer(model, density).render();
    if (pages === 1) return buffer;
    fallback ??= buffer;
  }
  return fallback as Buffer;
}
