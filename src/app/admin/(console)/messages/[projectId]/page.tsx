"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { adminJson } from "@/admin/lib/client";
import { formatDate } from "@/admin/lib/format";
import { useAdminQuery } from "@/admin/lib/useAdminQuery";
import { AdminButton, ErrorState, LoadingState, PageHeader } from "@/admin/ui/chrome";
import type { ProjectMessage } from "@/lib/messages/types";

type ConversationPayload = {
  projectId: string;
  projectReference: string;
  projectName: string;
  clientName: string;
  messages: ProjectMessage[];
};

export default function AdminMessageThreadPage() {
  const params = useParams<{ projectId: string }>();
  const { data, error, loading, reload, setData } = useAdminQuery<ConversationPayload>(
    params.projectId ? `/api/admin/messages/${params.projectId}` : null,
  );
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [data?.messages.length]);

  if (loading) return <LoadingState label="Loading conversation…" />;
  if (error || !data) {
    return <ErrorState message={error || "Conversation not found."} onRetry={() => void reload()} />;
  }

  async function onSend(event: React.FormEvent) {
    event.preventDefault();
    if (!params.projectId || !body.trim()) return;
    setBusy(true);
    setSendError("");
    try {
      const form = new FormData();
      form.append("body", body);
      const file = fileRef.current?.files?.[0];
      if (file) form.append("file", file);
      const created = await adminJson<ProjectMessage>(`/api/admin/messages/${params.projectId}`, {
        method: "POST",
        body: form,
      });
      setData({
        ...data!,
        messages: [...data!.messages, created],
      });
      setBody("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setSendError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={data.projectReference}
        description={`${data.clientName} · ${data.projectName}`}
        action={
          <div className="flex flex-wrap gap-3">
            <Link href={`/admin/client-projects/${data.projectId}`} className="text-[13px] text-[#93c5fd]">
              Project
            </Link>
            <Link href="/admin/messages" className="text-[13px] text-white/50 hover:text-white/80">
              All conversations
            </Link>
          </div>
        }
      />

      <div className="mb-5 max-h-[32rem] space-y-3 overflow-y-auto rounded-xl border border-white/8 bg-elevated p-4">
        {data.messages.length === 0 ? (
          <p className="text-sm text-white/45">No messages in this project yet. Send the first reply below.</p>
        ) : (
          data.messages.map((message) => (
            <div
              key={message.id}
              className={
                message.senderType === "ADMIN"
                  ? "rounded-lg border border-maroon/30 bg-maroon/15 px-4 py-3"
                  : "rounded-lg border border-white/8 bg-obsidian/70 px-4 py-3"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wide text-gold">
                  {message.senderType} · {message.senderName} · {message.kindLabel}
                  {message.unread ? " · Unread" : ""}
                </p>
                <p className="text-[12px] text-white/40">{formatDate(message.createdAt)}</p>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-white/85">{message.body}</p>
              {message.attachment ? (
                <a
                  href={`/api/admin/project-files/${message.attachment.id}/download`}
                  className="mt-3 inline-flex text-[13px] text-[#93c5fd] hover:underline"
                >
                  Attachment: {message.attachment.name}
                </a>
              ) : null}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSend} className="space-y-3 rounded-xl border border-white/8 bg-graphite p-5">
        <label className="block text-[12px] text-white/45">
          Reply
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            required
            placeholder="Type your reply…"
            className="mt-1.5 w-full resize-y rounded-lg border border-white/10 bg-obsidian px-3 py-2 text-sm text-white outline-none focus:border-gold"
          />
        </label>
        <label className="block text-[12px] text-white/45">
          Attachment (optional)
          <input
            ref={fileRef}
            type="file"
            className="mt-1.5 block w-full text-sm text-white/70 file:mr-3 file:rounded-lg file:border-0 file:bg-maroon file:px-3 file:py-2 file:text-sm file:text-white"
          />
        </label>
        {sendError ? <p className="text-sm text-red-300">{sendError}</p> : null}
        <AdminButton type="submit" disabled={busy || !body.trim()}>
          {busy ? "Sending…" : "Send reply"}
        </AdminButton>
      </form>
    </div>
  );
}
