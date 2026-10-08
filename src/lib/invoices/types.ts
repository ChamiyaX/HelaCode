export const invoiceTypes = ["project", "custom"] as const;
export type InvoiceType = (typeof invoiceTypes)[number];

export const invoiceTypeLabels: Record<InvoiceType, string> = {
  project: "Project",
  custom: "Custom",
};

export const invoiceStatuses = [
  "draft",
  "issued",
  "partially_paid",
  "paid",
  "overdue",
  "cancelled",
] as const;
export type InvoiceStatus = (typeof invoiceStatuses)[number];

export const invoiceStatusLabels: Record<InvoiceStatus, string> = {
  draft: "Draft",
  issued: "Issued",
  partially_paid: "Partially paid",
  paid: "Paid",
  overdue: "Overdue",
  cancelled: "Cancelled",
};

export const invoicePaymentMethods = ["bank_transfer", "cash", "card", "online", "other"] as const;
export type InvoicePaymentMethod = (typeof invoicePaymentMethods)[number];

export const invoicePaymentMethodLabels: Record<InvoicePaymentMethod, string> = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  card: "Card",
  online: "Online Payment",
  other: "Other",
};

export type InvoiceItem = {
  label: string;
  quantity: number;
  unitAmount: number;
  lineTotal: number;
};

export type InvoicePayment = {
  id: string;
  amount: number;
  paymentDate: string;
  paymentMethod: InvoicePaymentMethod;
  paymentReference: string;
  notes: string;
  createdAt: string;
};

export type InvoiceEvent = {
  id: string;
  action: string;
  summary: string;
  createdAt: string;
};

export type InvoiceTotals = {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
  amountPaid: number;
  balanceDue: number;
};

export type InvoiceRecord = InvoiceTotals & {
  id: string;
  number: string;
  invoiceType: InvoiceType;
  status: InvoiceStatus;
  projectId: string | null;
  clientId: string | null;
  clientName: string;
  companyName: string;
  phone: string;
  email: string;
  billingAddress: string;
  projectReference: string;
  projectDetails: string;
  invoiceDate: string;
  dueDate: string | null;
  notes: string;
  paymentTerms: string;
  taxEnabled: boolean;
  taxRate: number;
  currency: "LKR";
  issuedAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: InvoiceItem[];
  payments: InvoicePayment[];
  events: InvoiceEvent[];
};

export type InvoiceItemInput = {
  label: string;
  quantity: number;
  unitAmount: number;
};

export type InvoiceDraftInput = {
  invoiceType: InvoiceType;
  projectId?: string | null;
  clientId?: string | null;
  clientName: string;
  companyName: string;
  phone: string;
  email: string;
  billingAddress: string;
  projectReference: string;
  projectDetails: string;
  invoiceDate: string;
  dueDate: string | null;
  notes: string;
  paymentTerms: string;
  discountAmount: number;
  taxEnabled: boolean;
  taxRate: number;
  items: InvoiceItemInput[];
};

export type InvoicePaymentInput = {
  amount: number;
  paymentDate: string;
  paymentMethod: InvoicePaymentMethod;
  paymentReference: string;
  notes: string;
};

export type InvoiceProjectOption = {
  id: string;
  reference: string;
  projectName: string;
  projectDetails: string;
  clientId: string | null;
  clientName: string;
  companyName: string;
  phone: string;
  email: string;
};

export type InvoiceClientOption = {
  id: string;
  name: string;
  companyName: string;
  phone: string;
  email: string;
};

export function isInvoiceType(value: string): value is InvoiceType {
  return (invoiceTypes as readonly string[]).includes(value);
}

export function isInvoiceStatus(value: string): value is InvoiceStatus {
  return (invoiceStatuses as readonly string[]).includes(value);
}

export function isInvoicePaymentMethod(value: string): value is InvoicePaymentMethod {
  return (invoicePaymentMethods as readonly string[]).includes(value);
}

export function displayProjectReference(value: string | null | undefined) {
  const trimmed = (value ?? "").trim();
  return trimmed || "N/A";
}
