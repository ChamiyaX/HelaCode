import { PortalShell } from "@/components/portal/PortalShell";
import { buildPortalActions } from "@/lib/portal/actions";
import { requirePortalAuth } from "@/server/portal/auth";
import { loadPortalDashboard } from "@/server/portal/dashboard";

export default async function PortalQuotationsLayout({ children }: { children: React.ReactNode }) {
  const { session, project } = await requirePortalAuth();
  const data = await loadPortalDashboard(session.projectId, project);
  const actions = buildPortalActions({
    statusKey: data.project.statusKey,
    journey: data.journey,
    quotations: data.quotations.map((quote) => ({
      id: quote.id,
      statusKey: quote.statusKey,
      number: quote.number,
    })),
    paymentSummary: data.paymentSummary,
    hasRequirements: Boolean(data.project.requirements?.trim()),
    unreadFromStudio: data.unreadFromStudio,
  });

  return (
    <PortalShell
      projectName={data.project.projectName}
      reference={data.project.reference}
      actionCount={actions.filter((item) => item.urgency !== "low").length}
    >
      {children}
    </PortalShell>
  );
}
