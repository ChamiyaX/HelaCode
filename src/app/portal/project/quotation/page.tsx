import { QuotationPanel } from "@/components/portal/dashboard/DashboardPanels";
import { loadPortalPageData } from "@/server/portal/page-data";

export const metadata = { title: "Quotation" };

export default async function PortalQuotationPage() {
  const { data } = await loadPortalPageData();
  return <QuotationPanel data={data} />;
}
