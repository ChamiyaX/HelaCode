import Link from "next/link";
import { PortalEmpty, PortalSection } from "@/components/portal/dashboard/PortalSection";
import { ProjectJourney } from "@/components/portal/dashboard/ProjectJourney";
import { PortalBadge, PortalCard, PortalCta, PortalProgress, PortalStat } from "@/components/portal/ui/PortalUi";
import type { PortalDashboard } from "@/server/portal/dashboard";
import { stageGuide } from "@/lib/projects/stage-guide";
import { isManagedProjectStatus } from "@/lib/projects/statuses";

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function paymentTone(status: string): "neutral" | "gold" | "success" | "warn" {
  if (status === "PAID") return "success";
  if (status === "PARTIAL") return "gold";
  if (status === "PENDING") return "warn";
  return "neutral";
}

export function ProjectDetailsPanel({ data }: { data: PortalDashboard }) {
  const typeLabel = data.project.projectType
    ? data.project.projectType.replaceAll("_", " ")
    : "Website project";

  return (
    <div className="space-y-8">
      <PortalSection id="project" title="Your project">
        <div className="grid gap-4 sm:grid-cols-2">
          <PortalStat label="Project type" value={<span className="capitalize">{typeLabel}</span>} />
          <PortalStat label="Reference" value={<span className="font-mono text-lg">{data.project.reference}</span>} />
          <PortalStat label="Current stage" value={data.displayStatus} />
          <PortalCard>
            <PortalProgress value={data.displayProgress} label="Overall progress" size="lg" />
          </PortalCard>
        </div>
      </PortalSection>

      <PortalSection id="journey" title="Project timeline">
        <p className="mb-6 text-sm leading-relaxed text-cool">
          A simple view of where things stand — from your first enquiry through to handover.
        </p>
        <PortalCard>
          <ProjectJourney
            steps={data.journey}
            currentDetail={
              isManagedProjectStatus(data.project.statusKey) ? stageGuide[data.project.statusKey].client : undefined
            }
          />
        </PortalCard>
      </PortalSection>
    </div>
  );
}

export function RequirementsPanel({ data }: { data: PortalDashboard }) {
  return (
    <PortalSection id="requirements" title="Questionnaire & requirements">
      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-cool">
        This is the brief you submitted when you started the project. If anything needs updating, message HelaCode or
        upload files.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <PortalStat label="Estimated project cost" value={data.estimateLabel} hint="Guide only until an official quotation is accepted." />
        <PortalStat
          label="Project type"
          value={
            <span className="capitalize">
              {data.project.projectType ? data.project.projectType.replaceAll("_", " ") : "Website project"}
            </span>
          }
        />
      </div>
      {data.project.requirements ? (
        <PortalCard className="mt-4">
          <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">Brief summary</p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-soft">{data.project.requirements}</p>
        </PortalCard>
      ) : (
        <div className="mt-4">
          <PortalEmpty>
            Your detailed answers are saved with this project. Upload any missing logos, copy, or references in Files.
          </PortalEmpty>
        </div>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <PortalCta href="/portal/project/files">Upload content</PortalCta>
        <PortalCta href="/portal/project/messages" variant="ghost">
          Ask a question
        </PortalCta>
      </div>
    </PortalSection>
  );
}

export function QuotationPanel({ data }: { data: PortalDashboard }) {
  const latest = data.quotations[0];
  const needsAction = latest && ["sent", "viewed"].includes(latest.statusKey);

  return (
    <PortalSection id="quotation" title="Quotation">
      <PortalCard className="mb-5 border-gold/20 bg-gold/[0.05]">
        <p className="text-[0.7rem] uppercase tracking-[0.16em] text-gold">Estimated project cost</p>
        <p className="mt-2 font-display text-2xl text-soft">{data.estimateLabel}</p>
        <p className="mt-2 text-sm text-cool">A starting guide from your questionnaire. Official quotes appear below.</p>
      </PortalCard>

      {data.quotations.length === 0 ? (
        <PortalEmpty>
          An official quotation will appear here once HelaCode prepares and sends it. Until then, the estimate above is a
          guide only.
        </PortalEmpty>
      ) : (
        <div className="space-y-4">
          <PortalCard className={needsAction ? "border-amber-500/25 bg-amber-500/[0.06]" : "border-gold/25 bg-gradient-to-br from-maroon/20 to-elevated/80"}>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-[0.65rem] uppercase tracking-[0.22em] text-gold">
                {needsAction ? "Action needed" : "Official quotation"}
              </p>
              <PortalBadge tone={needsAction ? "warn" : latest.statusKey === "accepted" ? "success" : "gold"}>
                {latest.status}
              </PortalBadge>
            </div>
            <p className="mt-3 font-display text-2xl text-soft">{latest.number}</p>
            <p className="mt-2 text-sm text-cool">
              {latest.total}
              {latest.validUntil ? ` · Valid until ${formatDate(latest.validUntil)}` : ""}
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Link
                href={`/portal/quotations/${latest.id}`}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-maroon px-5 text-sm text-soft transition hover:bg-crimson"
              >
                {needsAction ? "Review & respond" : "View quotation"}
              </Link>
              <a
                href={`/api/portal/quotations/${latest.id}/pdf`}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-white/12 px-5 text-sm text-soft transition hover:border-gold/40 hover:text-gold"
              >
                Download PDF
              </a>
            </div>
          </PortalCard>
          {data.quotations.length > 1 ? (
            <ul className="space-y-2">
              {data.quotations.slice(1).map((quote) => (
                <li key={quote.id}>
                  <Link
                    href={`/portal/quotations/${quote.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-elevated/40 px-4 py-3 text-sm text-cool transition hover:border-white/12 hover:text-soft"
                  >
                    <span>
                      {quote.number} · {quote.status}
                    </span>
                    <span className="tabular-nums text-soft">{quote.total}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      )}
    </PortalSection>
  );
}

export function PaymentsPanel({ data }: { data: PortalDashboard }) {
  const summary = data.paymentSummary;

  return (
    <PortalSection id="payments" title="Payments">
      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-cool">
        Payment records appear after HelaCode confirms a transfer. Bank or card details are never shown here.
      </p>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <PortalStat label="Project cost" value={summary.projectCostLabel} />
        <PortalStat label="Paid so far" value={summary.amountPaidLabel} />
        <PortalStat label="Remaining" value={<span className="text-gold">{summary.amountRemainingLabel}</span>} />
        <PortalCard>
          <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">Payment status</p>
          <div className="mt-3">
            <PortalBadge tone={paymentTone(summary.statusLabel)}>{summary.statusLabel}</PortalBadge>
          </div>
        </PortalCard>
      </div>

      {data.payments.length === 0 ? (
        <PortalEmpty>No payments have been recorded yet.</PortalEmpty>
      ) : (
        <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.06] bg-elevated/40">
          {data.payments.map((payment) => (
            <li key={payment.reference} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-sm text-soft">{payment.reference}</p>
                  <PortalBadge tone={paymentTone(payment.status)}>{payment.status}</PortalBadge>
                </div>
                <p className="mt-1 text-sm text-cool">
                  {payment.paymentType} · {payment.paymentMethod}
                  {payment.paymentDate
                    ? ` · ${formatDate(payment.paymentDate)}`
                    : payment.paidAt
                      ? ` · ${formatDate(payment.paidAt)}`
                      : ` · ${formatDate(payment.createdAt)}`}
                </p>
              </div>
              <p className="tabular-nums text-soft">{payment.amount}</p>
            </li>
          ))}
        </ul>
      )}
    </PortalSection>
  );
}

export function SupportPanel({
  email,
  whatsappHref,
}: {
  email?: string;
  whatsappHref?: string;
}) {
  return (
    <PortalSection id="support" title="Support">
      <PortalCard>
        <p className="text-sm leading-relaxed text-cool">
          Need help with your project, quotation, or portal access? Reach HelaCode directly — mention your project
          reference so we can help quickly.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          {email ? (
            <a
              href={`mailto:${email}`}
              className="inline-flex min-h-11 items-center rounded-full border border-white/12 px-5 text-sm text-soft transition hover:border-gold/40 hover:text-gold"
            >
              Email studio
            </a>
          ) : null}
          {whatsappHref ? (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-full bg-maroon px-5 text-sm text-soft transition hover:bg-crimson"
            >
              WhatsApp
            </a>
          ) : (
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center rounded-full bg-maroon px-5 text-sm text-soft transition hover:bg-crimson"
            >
              Contact HelaCode
            </Link>
          )}
          <PortalCta href="/portal/project/messages" variant="ghost">
            Message in portal
          </PortalCta>
        </div>
      </PortalCard>
    </PortalSection>
  );
}
