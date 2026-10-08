"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { notificationKindLabels, type NotificationKind, type NotificationRecord } from "@/lib/notifications/types";
import { cn } from "@/lib/cn";
import { sanitizeAppHref } from "@/lib/security/safe-href";

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function kindLabel(kind: string) {
  return notificationKindLabels[kind as NotificationKind] ?? "Update";
}

export function NotificationBell({
  apiPath,
  centerHref,
  variant = "admin",
}: {
  apiPath: string;
  centerHref: string;
  variant?: "admin" | "portal";
}) {
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch(`${apiPath}?limit=8`, { credentials: "same-origin" });
      const data = (await response.json()) as {
        notifications?: NotificationRecord[];
        unread?: number;
        error?: string;
      };
      if (!response.ok) return;
      setItems(Array.isArray(data.notifications) ? data.notifications.slice(0, 8) : []);
      setUnread(typeof data.unread === "number" ? data.unread : 0);
    } catch {
      /* ignore */
    }
  }, [apiPath]);

  useEffect(() => {
    // Initial fetch and polling for notifications
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional: fetch from external API
    void refresh();
    const timer = window.setInterval(() => void refresh(), 45_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  useEffect(() => {
    if (!open) return;
    function onDoc(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  async function markOne(id: string) {
    setLoading(true);
    try {
      const response = await fetch(apiPath, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ id }),
      });
      const data = (await response.json()) as { unread?: number };
      if (response.ok) {
        setItems((current) =>
          current.map((item) => (item.id === id ? { ...item, readAt: item.readAt || new Date().toISOString() } : item)),
        );
        if (typeof data.unread === "number") setUnread(data.unread);
      }
    } finally {
      setLoading(false);
    }
  }

  async function markAll() {
    setLoading(true);
    try {
      const response = await fetch(apiPath, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ all: true }),
      });
      if (response.ok) {
        setUnread(0);
        setItems((current) =>
          current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })),
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        className={cn(
          "relative inline-flex h-11 w-11 items-center justify-center rounded-full border transition",
          variant === "admin"
            ? "border-white/10 text-white/70 hover:bg-white/5 hover:text-white"
            : "border-white/10 text-cool hover:border-gold/30 hover:text-gold",
        )}
        aria-label={unread ? `${unread} unread notifications` : "Notifications"}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          if (!open) void refresh();
        }}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold text-obsidian">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className={cn(
            "absolute right-0 z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-graphite shadow-2xl",
            variant === "portal" && "bg-elevated",
          )}
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/8 px-4 py-3">
            <p className="text-sm font-medium text-white">Notifications</p>
            <button
              type="button"
              className="inline-flex min-h-11 items-center text-[12px] text-white/45 hover:text-gold disabled:opacity-40"
              disabled={loading || unread === 0}
              onClick={() => void markAll()}
            >
              Mark all read
            </button>
          </div>
          <ul className="max-h-80 overflow-y-auto">
            {items.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-white/45">You’re all caught up.</li>
            ) : (
              items.map((item) => (
                <li key={item.id} className={cn("border-b border-white/[0.05]", !item.readAt && "bg-gold/[0.04]")}>
                  <Link
                    href={sanitizeAppHref(
                      item.href || centerHref,
                      variant === "admin" ? ["/admin"] : ["/portal"],
                      centerHref,
                    )}
                    className="block px-4 py-3 transition hover:bg-white/[0.03]"
                    onClick={() => {
                      if (!item.readAt) void markOne(item.id);
                      setOpen(false);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11px] uppercase tracking-[0.14em] text-gold/80">{kindLabel(item.kind)}</p>
                      <p className="shrink-0 text-[11px] text-white/35">{formatWhen(item.createdAt)}</p>
                    </div>
                    <p className="mt-1 text-sm font-medium text-white">{item.title}</p>
                    {item.body ? <p className="mt-1 line-clamp-2 text-[12px] text-white/50">{item.body}</p> : null}
                  </Link>
                </li>
              ))
            )}
          </ul>
          <div className="border-t border-white/8 px-4 py-2.5">
            <Link
              href={centerHref}
              className="text-[13px] text-gold hover:underline"
              onClick={() => setOpen(false)}
            >
              Open notification center
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
