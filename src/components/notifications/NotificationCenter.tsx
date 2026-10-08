"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { notificationKindLabels, type NotificationKind, type NotificationRecord } from "@/lib/notifications/types";
import { cn } from "@/lib/cn";
import { sanitizeAppHref } from "@/lib/security/safe-href";

function formatWhen(value: string) {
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

function kindLabel(kind: string) {
  return notificationKindLabels[kind as NotificationKind] ?? "Update";
}

const adminFilters = [
  { key: "all", label: "All" },
  { key: "enquiry", label: "Enquiries", kinds: ["enquiry.new", "project.submitted"] },
  { key: "messages", label: "Messages", kinds: ["message.new"] },
  { key: "quotations", label: "Quotations", kinds: ["quotation.created", "quotation.sent", "quotation.accepted", "quotation.change_requested"] },
  { key: "payments", label: "Payments", kinds: ["payment.recorded"] },
  { key: "approvals", label: "Approvals", kinds: ["quotation.accepted", "quotation.change_requested", "client.action_required"] },
] as const;

const portalFilters = [
  { key: "all", label: "All" },
  { key: "actions", label: "Action required", kinds: ["client.action_required", "quotation.sent"] },
  { key: "payments", label: "Payments", kinds: ["payment.recorded"] },
  { key: "messages", label: "Messages", kinds: ["message.new"] },
  { key: "updates", label: "Updates", kinds: ["project.status_changed", "file.uploaded", "quotation.accepted"] },
] as const;

export function NotificationCenter({
  apiPath,
  variant,
}: {
  apiPath: string;
  variant: "admin" | "portal";
}) {
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [unread, setUnread] = useState(0);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const filters = variant === "admin" ? adminFilters : portalFilters;

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(apiPath, { credentials: "same-origin" });
      const data = (await response.json()) as {
        notifications?: NotificationRecord[];
        unread?: number;
        error?: string;
      };
      if (!response.ok) throw new Error(data.error || "Could not load notifications.");
      setItems(data.notifications ?? []);
      setUnread(data.unread ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load notifications.");
    } finally {
      setLoading(false);
    }
  }, [apiPath]);

  useEffect(() => {
    // Initial fetch of notifications from API
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch from external API
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const selected = filters.find((item) => item.key === filter);
    if (!selected || selected.key === "all" || !("kinds" in selected)) return items;
    return items.filter((item) => selected.kinds.includes(item.kind as never));
  }, [filter, filters, items]);

  async function markOne(id: string) {
    const response = await fetch(apiPath, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ id }),
    });
    if (!response.ok) return;
    const data = (await response.json()) as { unread?: number };
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, readAt: item.readAt || new Date().toISOString() } : item)),
    );
    if (typeof data.unread === "number") setUnread(data.unread);
  }

  async function markAll() {
    const response = await fetch(apiPath, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ all: true }),
    });
    if (!response.ok) return;
    setUnread(0);
    setItems((current) =>
      current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })),
    );
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">Notifications</h1>
          <p className="mt-1 text-sm text-white/50">
            {unread > 0 ? `${unread} unread` : "All caught up"}
            {variant === "admin"
              ? " · Enquiries, messages, quotations, payments, and approvals"
              : " · Project updates and actions for you"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void markAll()}
          disabled={unread === 0}
          className="rounded-lg border border-white/12 px-3 py-2 text-[13px] text-white/75 hover:bg-white/5 disabled:opacity-40"
        >
          Mark all as read
        </button>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            className={cn(
              "rounded-full px-3 py-1.5 text-[12px] transition",
              filter === item.key
                ? "bg-maroon/25 text-gold"
                : "border border-white/10 text-white/55 hover:text-white",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? <p className="text-sm text-white/45">Loading notifications…</p> : null}
      {error ? <p className="text-sm text-red-300">{error}</p> : null}

      {!loading && !error && visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/10 px-5 py-10 text-sm text-white/45">
          No notifications in this view yet.
        </div>
      ) : null}

      <ul className="space-y-2">
        {visible.map((item) => (
          <li key={item.id}>
            <Link
              href={sanitizeAppHref(
                item.href || (variant === "admin" ? "/admin" : "/portal/project"),
                variant === "admin" ? ["/admin"] : ["/portal"],
                variant === "admin" ? "/admin" : "/portal/project",
              )}
              onClick={() => {
                if (!item.readAt) void markOne(item.id);
              }}
              className={cn(
                "block rounded-xl border px-4 py-3 transition hover:border-white/16",
                item.readAt
                  ? "border-white/8 bg-elevated/40"
                  : "border-gold/20 bg-gold/[0.05]",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-[0.14em] text-gold/85">{kindLabel(item.kind)}</p>
                <p className="text-[12px] text-white/35">{formatWhen(item.createdAt)}</p>
              </div>
              <p className="mt-1.5 text-sm font-medium text-white">{item.title}</p>
              {item.body ? <p className="mt-1 text-sm text-white/55">{item.body}</p> : null}
              {item.projectReference ? (
                <p className="mt-2 font-mono text-[11px] text-white/35">
                  {item.projectReference}
                  {item.projectName ? ` · ${item.projectName}` : ""}
                </p>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
