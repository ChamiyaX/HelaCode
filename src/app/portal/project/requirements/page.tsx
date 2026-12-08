import { RequirementsPanel } from "@/components/portal/dashboard/DashboardPanels";
import { loadPortalPageData } from "@/server/portal/page-data";

export const metadata = { title: "Requirements" };

export default async function PortalRequirementsPage() {
  const { data } = await loadPortalPageData();
  return <RequirementsPanel data={data} />;
}
