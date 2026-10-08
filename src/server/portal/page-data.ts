import { getPublicCatalog } from "@/lib/data/public";
import { buildPortalActions, portalHappeningCopy, type PortalAction } from "@/lib/portal/actions";
import { listPortalProjectFiles } from "@/server/files/store";
import { requirePortalAuth } from "@/server/portal/auth";
import { loadPortalDashboard, type PortalDashboard } from "@/server/portal/dashboard";
import { listPortalMessages } from "@/server/messages/store";
import type { ProjectMessage } from "@/lib/messages/types";
import type { ProjectFileRecord } from "@/lib/files/types";

export type PortalPageData = {
  data: PortalDashboard;
  actions: PortalAction[];
  happening: string;
  needToDo: string;
  files: ProjectFileRecord[];
  messages: ProjectMessage[];
  supportEmail: string;
  whatsappHref: string;
};

export async function loadPortalPageData(): Promise<PortalPageData> {
  const { session, project } = await requirePortalAuth();
  const [data, catalog, files, messages] = await Promise.all([
    loadPortalDashboard(session.projectId, project),
    getPublicCatalog(),
    listPortalProjectFiles(session.projectId),
    listPortalMessages(session.projectId),
  ]);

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

  const copy = portalHappeningCopy({
    displayStatus: data.displayStatus,
    statusKey: data.project.statusKey,
    actions,
  });

  return {
    data,
    actions,
    happening: copy.happening,
    needToDo: copy.needToDo,
    files,
    messages,
    supportEmail: catalog.settings.studioEmail || "",
    whatsappHref: catalog.whatsapp?.href || "",
  };
}
