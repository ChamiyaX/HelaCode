import { ProjectDetailsPanel } from "@/components/portal/dashboard/DashboardPanels";
import { loadPortalPageData } from "@/server/portal/page-data";

export const metadata = { title: "Project Details" };

export default async function PortalProjectDetailsPage() {
  const { data } = await loadPortalPageData();
  return <ProjectDetailsPanel data={data} />;
}
