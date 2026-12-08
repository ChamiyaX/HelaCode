"use client";

import { Field, Select, TextArea, TextInput, Toggle } from "@/admin/ui/fields";
import { computeInvoiceTotals } from "@/lib/invoices/totals";
import {
  type InvoiceClientOption,
  type InvoiceDraftInput,
  type InvoiceProjectOption,
  type InvoiceType,
} from "@/lib/invoices/types";
import { formatLkr } from "@/lib/pricing/format";

const emptyItem = { label: "", quantity: 1, unitAmount: 0 };

function isoDaysFromToday(days: number) {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" });
  const date = new Date(`${today}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function blankInvoiceDraft(invoiceType: InvoiceType): InvoiceDraftInput {
  return {
    invoiceType,
    projectId: null,
    clientId: null,
    clientName: "",
    companyName: "",
    phone: "",
    email: "",
    billingAddress: "",
    projectReference: "",
    projectDetails: "",
    invoiceDate: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Colombo" }),
    dueDate: isoDaysFromToday(7),
    notes: "",
    paymentTerms: "Payment is due by the date on this invoice.",
    discountAmount: 0,
    taxEnabled: false,
    taxRate: 0,
    items: [{ ...emptyItem }],
  };
}

export function InvoiceForm({
  value,
  onChange,
  projects = [],
  clients = [],
  lockProject = false,
}: {
  value: InvoiceDraftInput;
  onChange: (next: InvoiceDraftInput) => void;
  projects?: InvoiceProjectOption[];
  clients?: InvoiceClientOption[];
  lockProject?: boolean;
}) {
  const totals = computeInvoiceTotals({
    items: value.items,
    discountAmount: Number(value.discountAmount) || 0,
    taxEnabled: value.taxEnabled,
    taxRate: Number(value.taxRate) || 0,
    amountPaid: 0,
  });

  function set<K extends keyof InvoiceDraftInput>(key: K, next: InvoiceDraftInput[K]) {
    onChange({ ...value, [key]: next });
  }

  function applyProject(projectId: string) {
    const project = projects.find((item) => item.id === projectId);
    if (!project) {
      onChange({ ...value, projectId: null, projectReference: value.invoiceType === "custom" ? "" : value.projectReference });
      return;
    }
    onChange({
      ...value,
      projectId: project.id,
      clientId: project.clientId,
      clientName: project.clientName,
      companyName: project.companyName,
      phone: project.phone,
      email: project.email,
      projectReference: project.reference,
      projectDetails: value.projectDetails || project.projectDetails,
    });
  }

  function applyClient(clientId: string) {
    const client = clients.find((item) => item.id === clientId);
    if (!client) {
      onChange({ ...value, clientId: null });
      return;
    }
    onChange({
      ...value,
      clientId: client.id,
      projectId: null,
      projectReference: "",
      clientName: client.name,
      companyName: client.companyName,
      phone: client.phone,
      email: client.email,
    });
  }

  return (
    <div className="space-y-6">
      {value.invoiceType === "custom" && !lockProject ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Link to a project" hint="Optional. The invoice then appears in that project's portal.">
            <Select value={value.projectId ?? ""} onChange={(event) => applyProject(event.target.value)}>
              <option value="">No project</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.reference} · {project.projectName}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Or assign to a client" hint="Shown in that client's portal without a project reference.">
            <Select
              value={value.projectId ? "" : (value.clientId ?? "")}
              disabled={Boolean(value.projectId)}
              onChange={(event) => applyClient(event.target.value)}
            >
              <option value="">Admin only</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                  {client.companyName ? ` · ${client.companyName}` : ""}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Client name">
          <TextInput value={value.clientName} onChange={(event) => set("clientName", event.target.value)} />
        </Field>
        <Field label="Company name">
          <TextInput value={value.companyName} onChange={(event) => set("companyName", event.target.value)} />
        </Field>
        <Field label="Phone">
          <TextInput value={value.phone} onChange={(event) => set("phone", event.target.value)} />
        </Field>
        <Field label="Email">
          <TextInput type="email" value={value.email} onChange={(event) => set("email", event.target.value)} />
        </Field>
        <Field label="Project reference" hint={value.invoiceType === "custom" ? "Leave blank to show N/A." : undefined}>
          <TextInput
            value={value.projectReference}
            disabled={lockProject || value.invoiceType === "project"}
            onChange={(event) => set("projectReference", event.target.value)}
          />
        </Field>
        <Field label="Invoice date">
          <TextInput type="date" value={value.invoiceDate} onChange={(event) => set("invoiceDate", event.target.value)} />
        </Field>
        <Field label="Due date">
          <TextInput
            type="date"
            min={value.invoiceDate || undefined}
            value={value.dueDate ?? ""}
            onChange={(event) => set("dueDate", event.target.value || null)}
          />
        </Field>
      </div>

      <Field label="Billing address">
        <TextArea value={value.billingAddress} onChange={(event) => set("billingAddress", event.target.value)} />
      </Field>
      <Field label="Project details">
        <TextArea value={value.projectDetails} onChange={(event) => set("projectDetails", event.target.value)} />
      </Field>

      <div className="space-y-3">
        <p className="text-[12px] font-medium text-white/60">Invoice items</p>
        {value.items.map((item, index) => (
          <div key={index} className="grid gap-2 rounded-lg border border-white/8 p-3 sm:grid-cols-[1fr_88px_120px_auto]">
            <TextInput
              placeholder="Description"
              value={item.label}
              onChange={(event) => {
                const items = value.items.slice();
                items[index] = { ...item, label: event.target.value };
                set("items", items);
              }}
            />
            <TextInput
              type="number"
              min={0.01}
              step="0.01"
              aria-label="Quantity"
              value={item.quantity}
              onChange={(event) => {
                const items = value.items.slice();
                // Keep an emptied field empty while typing; the server rejects a missing quantity.
                items[index] = { ...item, quantity: event.target.value === "" ? ("" as unknown as number) : Number(event.target.value) };
                set("items", items);
              }}
            />
            <TextInput
              type="number"
              min={0}
              step="0.01"
              aria-label="Unit amount"
              value={item.unitAmount}
              onChange={(event) => {
                const items = value.items.slice();
                items[index] = { ...item, unitAmount: event.target.value === "" ? ("" as unknown as number) : Number(event.target.value) };
                set("items", items);
              }}
            />
            <button
              type="button"
              className="min-h-11 text-left text-[13px] text-red-300 sm:text-center"
              onClick={() => set("items", value.items.filter((_, itemIndex) => itemIndex !== index))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          type="button"
          className="min-h-11 text-[13px] font-medium text-gold"
          onClick={() => set("items", [...value.items, { ...emptyItem }])}
        >
          Add item
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Discount (Rs.)">
          <TextInput
            type="number"
            min={0}
            step="0.01"
            value={value.discountAmount}
            onChange={(event) => set("discountAmount", Number(event.target.value))}
          />
        </Field>
        <div className="sm:col-span-2 sm:pt-7">
          <Toggle checked={value.taxEnabled} onChange={(taxEnabled) => set("taxEnabled", taxEnabled)} label="Add tax" />
        </div>
        {value.taxEnabled ? (
          <Field label="Tax rate (%)">
            <TextInput
              type="number"
              min={0}
              max={100}
              step="0.01"
              value={value.taxRate}
              onChange={(event) => set("taxRate", Number(event.target.value))}
            />
          </Field>
        ) : null}
      </div>

      <div className="grid gap-2 rounded-xl border border-white/8 bg-obsidian px-4 py-3 text-sm sm:grid-cols-2">
        <p className="text-white/55">Subtotal <span className="float-right text-white">{formatLkr(totals.subtotal)}</span></p>
        <p className="text-white/55">Discount <span className="float-right text-white">{formatLkr(totals.discountAmount)}</span></p>
        <p className="text-white/55">Tax <span className="float-right text-white">{formatLkr(totals.taxAmount)}</span></p>
        <p className="font-medium text-gold">Grand total <span className="float-right">{formatLkr(totals.total)}</span></p>
      </div>

      <Field label="Payment terms">
        <TextArea value={value.paymentTerms} onChange={(event) => set("paymentTerms", event.target.value)} />
      </Field>
      <Field label="Notes">
        <TextArea value={value.notes} onChange={(event) => set("notes", event.target.value)} />
      </Field>
    </div>
  );
}
