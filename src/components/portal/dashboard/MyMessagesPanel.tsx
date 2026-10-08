"use client";

import { useEffect, useRef, useState } from "react";
import { PortalEmpty, PortalSection } from "@/components/portal/dashboard/PortalSection";
import {
  clientMessageKinds,
  messageKindLabels,
  type ClientMessageKind,
  type ProjectMessage,
} from "@/lib/messages/types";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function MyMessagesPanel({ initialMessages }: { initialMessages: ProjectMessage[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [kind, setKind] = useState<ClientMessageKind>("question");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  useEffect(() => {
    void fetch("/api/portal/messages", { credentials: "same-origin" })
      .then(async (response) => {
        const data = (await response.json().catch(() => [])) as ProjectMessage[] | { error?: string };
        if (response.ok && Array.isArray(data)) setMessages(data);
      })
      .catch(() => undefined);
  }, []);

  async function onSend(event: React.FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("body", body);
      form.append("kind", kind);
      const file = fileRef.current?.files?.[0];
      if (file) form.append("file", file);
      const response = await fetch("/api/portal/messages", {
        method: "POST",
        body: form,
        credentials: "same-origin",
      });
      const data = (await response.json().catch(() => ({}))) as ProjectMessage & { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not send.");
      setMessages((current) => [...current, data]);
      setBody("");
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <PortalSection id="messages" title="Messages">
      <p className="mb-6 max-w-2xl text-sm leading-relaxed text-cool">
        Private conversation for this project only. Ask questions, share feedback, or request revisions.
      </p>
      <div className="mb-5 max-h-[28rem] space-y-3 overflow-y-auto rounded-2xl border border-white/[0.06] bg-elevated/40 p-4">
        {messages.length === 0 ? (
          <PortalEmpty>
            Ask a question, share feedback, send requirements, or request a revision. HelaCode replies in this same
            thread — only for this project.
          </PortalEmpty>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={
                message.senderType === "CLIENT"
                  ? "rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3"
                  : "rounded-2xl border border-gold/15 bg-maroon/10 px-4 py-3"
              }
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[0.7rem] uppercase tracking-[0.14em] text-gold">
                  {message.senderType === "CLIENT" ? "You" : message.senderName} · {message.kindLabel}
                </p>
                <p className="text-xs text-muted">{formatDate(message.createdAt)}</p>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-soft">{message.body}</p>
              {message.attachment ? (
                <a
                  href={`/api/portal/files/${message.attachment.id}/download`}
                  className="mt-3 inline-flex text-sm text-gold hover:text-soft"
                >
                  Attachment: {message.attachment.name} ({message.attachment.sizeLabel})
                </a>
              ) : null}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSend} className="space-y-3 rounded-2xl border border-white/[0.06] bg-elevated/50 p-4">
        <label className="block text-[0.7rem] uppercase tracking-[0.14em] text-cool">
          Message type
          <select
            value={kind}
            onChange={(event) => setKind(event.target.value as ClientMessageKind)}
            className="mt-2 w-full rounded-xl border border-white/10 bg-obsidian px-3 py-2.5 text-sm text-soft"
          >
            {clientMessageKinds.map((value) => (
              <option key={value} value={value}>
                {messageKindLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[0.7rem] uppercase tracking-[0.14em] text-cool">
          Message
          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            required
            placeholder="Type your message..."
            className="mt-2 w-full resize-y rounded-xl border border-white/10 bg-obsidian px-3 py-3 text-sm text-soft placeholder:text-muted outline-none focus:border-gold/40"
          />
        </label>
        <label className="block text-[0.7rem] uppercase tracking-[0.14em] text-cool">
          Attachment (optional)
          <input
            ref={fileRef}
            type="file"
            className="mt-2 block w-full text-sm text-cool file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-4 file:py-2 file:text-sm file:text-soft"
          />
        </label>
        {error ? <p className="text-sm text-red-300">{error}</p> : null}
        <button
          type="submit"
          disabled={busy || !body.trim()}
          className="inline-flex min-h-11 items-center justify-center rounded-full bg-maroon px-6 text-sm text-soft transition hover:bg-crimson disabled:opacity-50"
        >
          {busy ? "Sending…" : "Send"}
        </button>
      </form>
    </PortalSection>
  );
}
