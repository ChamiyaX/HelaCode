import { MyFilesPanel } from "@/components/portal/dashboard/MyFilesPanel";
import { loadPortalPageData } from "@/server/portal/page-data";

export const metadata = { title: "Files" };

export default async function PortalFilesPage() {
  const { files } = await loadPortalPageData();
  return <MyFilesPanel initialFiles={files} />;
}
