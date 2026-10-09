import "server-only";
import { existsSync, readFileSync } from "fs";
import path from "path";
import { siteConfig } from "@/lib/site";

export const STUDIO_EMAIL = "helacode.lk@gmail.com";

export const COMPUTER_GENERATED_NOTE =
  "This is a computer-generated document. A handwritten signature is not required.";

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

function readBrandFile(file: string): Buffer | null {
  try {
    if (!existsSync(/* turbopackIgnore: true */ file)) return null;
    return readFileSync(/* turbopackIgnore: true */ file);
  } catch {
    return null;
  }
}

export function loadMark(): Buffer | null {
  const dir = path.join(process.cwd(), "public", "brand");
  return (
    readBrandFile(path.join(dir, "helacode-pdf-logo.png")) ??
    readBrandFile(path.join(dir, "helacode-pdf-mark.png")) ??
    readBrandFile(path.join(dir, "helacode-official.png")) ??
    readBrandFile(path.join(dir, "helacode-og.png"))
  );
}
