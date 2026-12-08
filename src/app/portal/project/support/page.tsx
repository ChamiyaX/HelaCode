import { SupportPanel } from "@/components/portal/dashboard/DashboardPanels";
import { loadPortalPageData } from "@/server/portal/page-data";

export const metadata = { title: "Support" };

export default async function PortalSupportPage() {
  const { supportEmail, whatsappHref } = await loadPortalPageData();
  return <SupportPanel email={supportEmail || undefined} whatsappHref={whatsappHref || undefined} />;
}