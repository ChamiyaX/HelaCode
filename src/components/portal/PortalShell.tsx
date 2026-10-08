"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { PortalLogoutButton } from "@/components/portal/PortalLogoutButton";
import { isPortalNavActive, portalNav } from "@/lib/portal/nav";
import { cn } from "@/lib/cn";

export function PortalShell({
  children,
  projectName,
  reference,
  actionCount = 0,
}: {
  children: React.ReactNode;
  projectName: string;
  reference: string;
  actionCount?: number;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-8">
      {/* Mobile top bar */}
      <div className="mb-5 flex items-center justify-between gap-3 lg:hidden">
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/10 px-4 py-2.5 text-sm text-soft"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
          Menu
          {actionCount > 0 ? (
            <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[11px] text-gold">{actionCount}</span>
          ) : null}
        </button>
        <div className="flex items-center gap-2">
          <NotificationBell
            apiPath="/api/portal/notifications"
            centerHref="/portal/project/notifications"
            variant="portal"
          />
          <PortalLogoutButton />
        </div>
      </div>

      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/55 lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[16rem] flex-col border-r border-white/[0.06] bg-graphite p-4 transition-transform lg:static lg:z-auto lg:w-auto lg:translate-x-0 lg:border-0 lg:bg-transparent lg:p-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-2 lg:mb-6">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-soft">{projectName}</p>
            <p className="mt-1 font-mono text-[11px] tracking-wide text-cool">{reference}</p>
          </div>
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-cool lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Client portal" className="flex-1 space-y-0.5">
          {portalNav.map((item) => {
            const active = isPortalNavActive(pathname, item.href);
            const Icon = item.icon;
            const showBadge = item.href === "/portal/project" && actionCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex min-h-11 items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition",
                  active
                    ? "bg-maroon/20 text-gold"
                    : "text-cool hover:bg-white/[0.04] hover:text-soft",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="flex-1">{item.label}</span>
                {showBadge ? (
                  <span className="rounded-full bg-gold/20 px-1.5 py-0.5 text-[10px] text-gold">{actionCount}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="mt-6 hidden border-t border-white/[0.06] pt-4 lg:block">
          <PortalLogoutButton />
        </div>
      </aside>

      <div className="min-w-0">
        <div className="mb-5 hidden justify-end lg:flex">
          <NotificationBell
            apiPath="/api/portal/notifications"
            centerHref="/portal/project/notifications"
            variant="portal"
          />
        </div>
        {children}
      </div>
    </div>
  );
}
