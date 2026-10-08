"use client";

import Link from "next/link";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminResponsiveList } from "@/admin/ui/AdminResponsiveList";
import { EmptyState, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import type { MessageConversation } from "@/lib/messages/types";

export default function AdminMessagesPage() {
  const { data, error, loading, reload } = useAdminQuery<MessageConversation[]>("/api/admin/messages");

  if (loading) return <LoadingState label="Loading conversations…" />;
  if (error || !data) {
    return <ErrorState message={error || "Could not load messages."} onRetry={() => void reload()} />;
  }

  const totalUnread = data.reduce((sum, item) => sum + item.unreadCount, 0);

  return (
    <div>
      <PageHeader
        title="Messages"
        description={`${data.length} project conversation${data.length === 1 ? "" : "s"}${
          totalUnread ? ` · ${totalUnread} unread` : ""
        }. Each thread is isolated to one client project.`}
      />
      {data.length === 0 ? (
        <EmptyState
          title="No conversations yet"
          body="When a client sends a question, feedback, requirements, or revision request, it appears here."
        />
      ) : (
        <AdminResponsiveList
          rows={data}
          rowKey={(item) => item.projectId}
          rowClassName={(item) => (item.unreadCount ? "bg-maroon/10" : undefined)}
          mobileTitle={(item) => (
            <>
              <span className="block font-mono">{item.projectReference}</span>
              <span className="mt-0.5 block text-[12px] font-normal text-white/40">{item.projectName}</span>
            </>
          )}
          mobileHref={(item) => `/admin/messages/${item.projectId}`}
          mobileAside={(item) =>
            item.unreadCount > 0 ? (
              <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-maroon px-2 py-0.5 text-[12px] font-medium text-white">
                {item.unreadCount}
              </span>
            ) : null
          }
          columns={[
            {
              id: "project",
              header: "Project",
              cell: (item) => (
                <>
                  <Link
                    href={`/admin/messages/${item.projectId}`}
                    className="inline-flex min-h-11 items-center font-mono text-white hover:underline"
                  >
                    {item.projectReference}
                  </Link>
                  <p className="text-[12px] text-white/40">{item.projectName}</p>
                </>
              ),
            },
            {
              id: "client",
              header: "Client",
              mobileLabel: "Client",
              cell: (item) => <span className="text-white/70">{item.clientName}</span>,
            },
            {
              id: "last",
              header: "Last message",
              mobileLabel: "Last message",
              cell: (item) => (
                <div className="text-white/65">
                  <p className="line-clamp-2">{item.lastMessage}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wide text-white/35">
                    {item.lastSenderType}
                  </p>
                </div>
              ),
            },
            {
              id: "unread",
              header: "Unread",
              cell: (item) =>
                item.unreadCount > 0 ? (
                  <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-maroon px-2 py-0.5 text-[12px] font-medium text-white">
                    {item.unreadCount}
                  </span>
                ) : (
                  <span className="text-white/35">0</span>
                ),
            },
            {
              id: "timestamp",
              header: "Timestamp",
              mobileLabel: "Timestamp",
              cell: (item) => <span className="text-white/45">{formatDate(item.lastMessageAt)}</span>,
            },
          ]}
        />
      )}
    </div>
  );
}
