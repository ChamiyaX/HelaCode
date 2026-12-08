import { InvoicesPanel } from "@/components/portal/dashboard/InvoicesPanel";
import { listPortalInvoices } from "@/server/invoices/store";
import { requirePortalAuth } from "@/server/portal/auth";

export const metadata = { title: "Invoices" };

export default async function PortalInvoicesPage() {
  const { session } = await requirePortalAuth();
  const invoices = await listPortalInvoices(session.projectId);
  return <InvoicesPanel invoices={invoices} />;
}
