import { MyMessagesPanel } from "@/components/portal/dashboard/MyMessagesPanel";
import { markPortalMessagesRead } from "@/server/messages/store";
import { loadPortalPageData } from "@/server/portal/page-data";
import { requirePortalAuth } from "@/server/portal/auth";

export const metadata = { title: "Messages" };

export default async function PortalMessagesPage() {
  const { session } = await requirePortalAuth();
  const { messages } = await loadPortalPageData();
  await markPortalMessagesRead(session.projectId);
  return <MyMessagesPanel initialMessages={messages} />;
}
