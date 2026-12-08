import { PaymentsPanel } from "@/components/portal/dashboard/DashboardPanels";
import { loadPortalPageData } from "@/server/portal/page-data";

export const metadata = { title: "Payments" };

export default async function PortalPaymentsPage() {
  const { data } = await loadPortalPageData();
  return <PaymentsPanel data={data} />;
}
