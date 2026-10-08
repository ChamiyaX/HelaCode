import { formatLkr } from "@/lib/pricing/format";
import { quotationStatusLabels, type QuotationRecord } from "@/lib/quotations/types";
import type { PortalQuotation } from "@/server/quotations/store";
import { cn } from "@/lib/cn";

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function Block({ title, body }: { title: string; body: string }) {
  if (!body.trim()) return null;
  return (
    <section className="mt-8">
      <h3 className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-gold">{title}</h3>
      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-cool">{body}</p>
    </section>
  );
}

export function QuotationDocument({
  quotation,
  className,
}: {
  quotation: QuotationRecord | PortalQuotation;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "rounded-[1.5rem] border border-white/[0.08] bg-graphite/80 p-4 sm:p-6 md:p-8",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div className="min-w-0">
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.24em] text-gold">Quotation</p>
          <h1 className="mt-3 break-all font-display text-2xl tracking-tight text-soft sm:text-3xl">
            {quotation.number}
          </h1>
          <p className="mt-2 text-sm text-cool">Date {formatDate(quotation.issuedOn)}</p>
        </div>
        <span className="rounded-full border border-gold/30 bg-gold/10 px-3 py-1 text-[0.7rem] font-medium tracking-[0.12em] text-gold">
          {quotationStatusLabels[quotation.status]}
        </span>
      </header>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">Client</p>
          <p className="mt-2 text-soft">{quotation.clientName || "—"}</p>
          {quotation.clientBusiness ? <p className="mt-1 text-sm text-cool">{quotation.clientBusiness}</p> : null}
          {quotation.clientEmail ? <p className="mt-1 text-sm text-cool">{quotation.clientEmail}</p> : null}
          {quotation.clientPhone ? <p className="mt-1 text-sm text-cool">{quotation.clientPhone}</p> : null}
        </div>
        <div>
          <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">Project</p>
          <p className="mt-2 text-soft">{quotation.projectName || "—"}</p>
          {quotation.projectReference ? (
            <p className="mt-1 font-mono text-sm text-cool">{quotation.projectReference}</p>
          ) : null}
        </div>
      </div>

      <Block title="Project Overview" body={quotation.overview} />
      <Block title="Scope of Work" body={quotation.scopeOfWork} />
      <Block title="Pages" body={quotation.pagesText} />
      <Block title="Features" body={quotation.featuresText} />

      <section className="mt-8">
        <h3 className="font-mono text-[0.65rem] uppercase tracking-[0.18em] text-gold">Pricing</h3>
        {/* Mobile: stacked line items */}
        <ul className="mt-4 space-y-3 sm:hidden">
          {quotation.items.map((item, index) => (
            <li
              key={`${item.label}-${index}`}
              className="rounded-xl border border-white/[0.08] bg-elevated/40 px-4 py-3"
            >
              <p className="text-sm text-soft">{item.label}</p>
              <div className="mt-2 flex items-center justify-between gap-3 text-sm">
                <span className="text-cool">Qty {item.quantity}</span>
                <span className="tabular-nums text-soft">
                  {formatLkr(item.quantity * item.unitAmount)}
                </span>
              </div>
            </li>
          ))}
        </ul>
        {/* Desktop: table */}
        <div className="mt-4 hidden overflow-x-auto rounded-xl border border-white/[0.08] sm:block">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-elevated text-[11px] uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Qty</th>
                <th className="px-4 py-3 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {quotation.items.map((item, index) => (
                <tr key={`${item.label}-${index}`}>
                  <td className="px-4 py-3 text-soft">{item.label}</td>
                  <td className="px-4 py-3 text-cool">{item.quantity}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-soft">
                    {formatLkr(item.quantity * item.unitAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between gap-4 text-cool">
            <dt>Subtotal</dt>
            <dd className="tabular-nums text-soft">{formatLkr(quotation.subtotal)}</dd>
          </div>
          {quotation.discountAmount > 0 ? (
            <div className="flex justify-between gap-4 text-cool">
              <dt>Discount{quotation.discountLabel ? ` (${quotation.discountLabel})` : ""}</dt>
              <dd className="tabular-nums text-soft">− {formatLkr(quotation.discountAmount)}</dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4 border-t border-white/[0.08] pt-3 text-base font-medium text-soft">
            <dt>Total</dt>
            <dd className="font-display text-2xl text-gold">{formatLkr(quotation.total)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-cool">
            <dt>Advance ({quotation.advancePercent}%)</dt>
            <dd className="tabular-nums text-soft">{formatLkr(quotation.advanceAmount)}</dd>
          </div>
          <div className="flex justify-between gap-4 text-cool">
            <dt>Balance ({quotation.balancePercent}%)</dt>
            <dd className="tabular-nums text-soft">{formatLkr(quotation.balanceAmount)}</dd>
          </div>
        </dl>
      </section>

      <Block title="Estimated Timeline" body={quotation.timeline} />
      <Block title="Revision Policy" body={quotation.revisionPolicy} />
      <Block title="Client Responsibilities" body={quotation.clientResponsibilities} />
      <Block title="Exclusions" body={quotation.exclusions} />
      <Block title="Terms & Conditions" body={quotation.terms} />
      <Block title="Payment Terms" body={quotation.paymentTerms} />
      {quotation.clientNote ? <Block title="Note for you" body={quotation.clientNote} /> : null}

      {quotation.validUntil ? (
        <p className="mt-8 text-xs text-muted">Valid until {formatDate(quotation.validUntil)}</p>
      ) : null}
      {quotation.acceptedAt ? (
        <p className="mt-3 text-sm text-emerald-300">Accepted on {formatDate(quotation.acceptedAt)}</p>
      ) : null}
    </article>
  );
}
