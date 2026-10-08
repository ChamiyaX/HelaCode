export const clientFileCategories = ["logo", "images", "documents", "content", "reference"] as const;
export type ClientFileCategory = (typeof clientFileCategories)[number];

export const adminFileCategories = [
  "design_preview",
  "development_preview",
  "documents",
  "final_deliverable",
  "invoice",
  "quotation_pdf",
] as const;
export type AdminFileCategory = (typeof adminFileCategories)[number];

export const fileCategories = [
  ...clientFileCategories,
  "design_preview",
  "development_preview",
  "final_deliverable",
  "invoice",
  "quotation_pdf",
] as const;
export type FileCategory = (typeof fileCategories)[number];

export const fileCategoryLabels: Record<FileCategory, string> = {
  logo: "Logo",
  images: "Images",
  documents: "Documents",
  content: "Content",
  reference: "Reference files",
  design_preview: "Design previews",
  development_preview: "Development previews",
  final_deliverable: "Final deliverables",
  invoice: "Invoices",
  quotation_pdf: "Quotation PDFs",
};

export type FileVisibility = "client" | "admin";
export type FileUploader = "admin" | "client";

export type ProjectFileRecord = {
  id: string;
  projectId: string;
  name: string;
  category: FileCategory;
  categoryLabel: string;
  mimeType: string;
  sizeBytes: number;
  sizeLabel: string;
  uploadedBy: FileUploader;
  visibility: FileVisibility;
  createdAt: string;
  projectReference?: string;
  projectName?: string;
};

export type ProjectFileOption = {
  id: string;
  reference: string;
  projectName: string;
  clientName: string;
};

export const MAX_PROJECT_FILE_BYTES = 12 * 1024 * 1024;

export const ALLOWED_PROJECT_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  // SVG intentionally excluded — can carry script if previewed/inlined.
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/zip",
  "application/x-zip-compressed",
]);

export function isFileCategory(value: string): value is FileCategory {
  return (fileCategories as readonly string[]).includes(value);
}

export function isClientFileCategory(value: string): value is ClientFileCategory {
  return (clientFileCategories as readonly string[]).includes(value);
}

export function isAdminFileCategory(value: string): value is AdminFileCategory {
  return (adminFileCategories as readonly string[]).includes(value);
}

export function formatFileSize(size: number) {
  if (!Number.isFinite(size) || size <= 0) return "—";
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/** Extension derived only from MIME — never trust the client filename. */
export function extensionForMime(mime: string, _fallbackName = "") {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  if (mime === "image/gif") return "gif";
  if (mime === "application/pdf") return "pdf";
  if (mime === "text/plain") return "txt";
  if (mime === "text/csv") return "csv";
  if (mime === "application/msword") return "doc";
  if (mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx";
  if (mime === "application/vnd.ms-excel") return "xls";
  if (mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet") return "xlsx";
  if (mime === "application/zip" || mime === "application/x-zip-compressed") return "zip";
  const subtype = mime.split("/")[1]?.replace(/[^a-z0-9]/gi, "") ?? "";
  if (subtype && subtype.length <= 8) return subtype;
  return "bin";
}

export function sanitizeFileName(name: string) {
  return name.replace(/[\\/<>:"|?*\u0000-\u001f]/g, "_").trim().slice(0, 180) || "file";
}
