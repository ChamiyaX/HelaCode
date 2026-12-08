import { ActionRequired } from "@/components/portal/dashboard/ActionRequired";
import { DashboardHero } from "@/components/portal/dashboard/DashboardHero";
import { ProjectJourney } from "@/components/portal/dashboard/ProjectJourney";
import { PortalBadge, PortalCard, PortalCta, PortalStat } from "@/components/portal/ui/PortalUi";
import { stageGuide } from "@/lib/projects/stage-guide";
import { isManagedProjectStatus } from "@/lib/projects/statuses";
import { loadPortalPageData } from "@/server/portal/page-data";

export const metadata = { title: "Dashboard" };

export default async function PortalDashboardPage() {
  const { data, actions, happening, needToDo } = await loadPortalPageData();
  const latestQuote = data.quotations[0];
  const stage = isManagedProjectStatus(data.project.statusKey) ? stageGuide[data.project.statusKey] : null;

  return (
    <div className="space-y-10 sm:space-y-12">
      <DashboardHero
        projectName={data.project.projectName}
        reference={data.project.reference}
        status={data.displayStatus}
        progress={data.displayProgress}
        happening={happening}
        needToDo={needToDo}
        actionHref={actions[0]?.href}
      />

      <ActionRequired actions={actions} />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <PortalStat label="Stage" value={data.displayStatus} />
        <PortalStat label="Progress" value={`${data.displayProgress}%`} />
        <PortalStat label="Estimate" value={data.estimateLabel} />
        <PortalStat
          label="Payments"
          value={<PortalBadge tone={data.paymentSummary.statusLabel === "PAID" ? "success" : "gold"}>{data.paymentSummary.statusLabel}</PortalBadge>}
          hint={data.paymentSummary.amountRemainingLabel !== "—" ? `Remaining ${data.paymentSummary.amountRemainingLabel}` : undefined}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <PortalCard>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg text-soft">Timeline</h2>
            <PortalCta href="/portal/project/details" variant="ghost">
              Full project
            </PortalCta>
          </div>
          <ProjectJourney
            currentDetail={stage?.client}
            steps={data.journey.filter((step, index, all) => {
              if (step.phase !== "upcoming") return true;
              const firstUpcoming = all.findIndex((item) => item.phase === "upcoming");
              return index < firstUpcoming + 3;
            })}
          />
        </PortalCard>

        <div className="space-y-4">
          <PortalCard>
            <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">Quotation</p>
            {latestQuote ? (
              <>
                <p className="mt-3 font-display text-xl text-soft">{latestQuote.number}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <PortalBadge tone={["sent", "viewed"].includes(latestQuote.statusKey) ? "warn" : "gold"}>
                    {latestQuote.status}
                  </PortalBadge>
                  <span className="text-sm text-cool">{latestQuote.total}</span>
                </div>
                <div className="mt-5">
                  <PortalCta href={`/portal/quotations/${latestQuote.id}`}>
                    {["sent", "viewed"].includes(latestQuote.statusKey) ? "Review quotation" : "View quotation"}
                  </PortalCta>
                </div>
              </>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-cool">
                No official quotation yet. Your estimate is {data.estimateLabel}.
              </p>
            )}
          </PortalCard>

          <PortalCard>
            <p className="text-[0.7rem] uppercase tracking-[0.16em] text-cool">Quick links</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <PortalCta href="/portal/project/files" variant="ghost">
                Files
              </PortalCta>
              <PortalCta href="/portal/project/messages" variant="ghost">
                Messages
              </PortalCta>
              <PortalCta href="/portal/project/payments" variant="ghost">
                Payments
              </PortalCta>
              <PortalCta href="/portal/project/support" variant="ghost">
                Support
              </PortalCta>
            </div>
          </PortalCard>
        </div>
      </div>
    </div>
  );
}
