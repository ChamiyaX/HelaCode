import { PortalEmpty, PortalSection } from "@/components/portal/dashboard/PortalSection";
import { displayProjectReference, invoiceStatusLabels, type InvoiceRecord } from "@/lib/invoices/types";
import { formatLkr } from "@/lib/pricing/format";

export function InvoicesPanel({ invoices }: { invoices: InvoiceRecord[] }) {
  return (
    <PortalSection id="invoices" eyebrow="Billing" title="Invoices">
      {invoices.length === 0 ? (
        <PortalEmpty>HelaCode has not issued an invoice for this project yet.</PortalEmpty>
      ) : (
        <ul className="space-y-3">
          {invoices.map((invoice) => (
            <li key={invoice.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-sm text-soft">{invoice.number}</p>
                  <p className="mt-1 text-sm text-cool">
                    {invoiceStatusLabels[invoice.status]} · {displayProjectReference(invoice.projectReference)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <a
                    href={`/api/portal/invoices/${invoice.id}/pdf?view=1`}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex min-h-11 items-center text-sm font-medium text-soft hover:text-gold"
                  >
                    View
                  </a>
                  <a
                    href={`/api/portal/invoices/${invoice.id}/pdf`}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-gold"
                  >
                    Download PDF
                  </a>
                </div>
              </div>
              <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-cool">Total</dt>
                  <dd className="text-soft">{formatLkr(invoice.total)}</dd>
                </div>
                <div>
                  <dt className="text-cool">Paid</dt>
                  <dd className="text-soft">{formatLkr(invoice.amountPaid)}</dd>
                </div>
                <div>
                  <dt className="text-cool">Balance</dt>
                  <dd className="text-gold">{formatLkr(invoice.balanceDue)}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </PortalSection>
  );
}
