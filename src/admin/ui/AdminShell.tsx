"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import {
  adminConfig,
  adminNav,
  adminNavLinks,
  isNavParent,
  type AdminNavLink,
  type AdminNavParent,
} from "@/admin/config";
import { adminJson } from "@/admin/lib/client";
import { HelaCodeLogo } from "@/components/brand/HelaCodeLogo";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { cn } from "@/lib/cn";

function navActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Header breadcrumb, e.g. "Billing › Invoices". Longest matching href wins. */
function currentLabel(pathname: string) {
  const match = [...adminNavLinks]
    .filter((item) => navActive(pathname, item.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  if (!match) return "Admin";
  for (const section of adminNav) {
    for (const entry of section.items) {
      if (isNavParent(entry) && entry.children.includes(match)) return `${entry.label} › ${match.label}`;
    }
  }
  return match.label;
}

const linkClass = (active: boolean) =>
  cn(
    "flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] font-medium transition",
    active ? "bg-maroon/18 text-gold" : "text-white/65 hover:bg-white/5 hover:text-white",
  );

function NavLink({ item, pathname, onNavigate, sub = false }: { item: AdminNavLink; pathname: string; onNavigate: () => void; sub?: boolean }) {
  const active = navActive(pathname, item.href);
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(linkClass(active), sub && "min-h-10 py-2 pl-9 text-[12.5px]")}
    >
      <Icon className={cn("shrink-0", sub ? "h-3.5 w-3.5" : "h-4 w-4")} />
      {item.label}
    </Link>
  );
}

function NavParent({ entry, pathname, onNavigate }: { entry: AdminNavParent; pathname: string; onNavigate: () => void }) {
  const containsActive = entry.children.some((child) => navActive(pathname, child.href));
  const [manualOpen, setManualOpen] = useState<boolean | null>(null);
  const expanded = manualOpen ?? true;
  const Icon = entry.icon;
  const id = `admin-nav-${entry.label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div>
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setManualOpen(!expanded)}
        className={cn(linkClass(false), "w-full", containsActive && "text-white")}
      >
        <Icon className="h-4 w-4 shrink-0" />
        <span className="flex-1 text-left">{entry.label}</span>
        <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform", expanded ? "rotate-0" : "-rotate-90")} />
      </button>
      {expanded ? (
        <div id={id} className="mt-0.5 space-y-0.5">
          {entry.children.map((child) => (
            <NavLink key={child.href} item={child} pathname={pathname} onNavigate={onNavigate} sub />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const prevPathname = useRef(pathname);

  /* eslint-disable react-hooks/refs -- close menu on route change */
  if (prevPathname.current !== pathname) {
    prevPathname.current = pathname;
    if (open) setOpen(false);
  }
  /* eslint-enable react-hooks/refs */

  async function signOut() {
    setSigningOut(true);
    try {
      await adminJson("/api/admin/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
    }
  }

  return (
    <div className="admin-app flex min-h-full bg-obsidian text-soft">
      {open ? (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-black/55 lg:hidden"
          aria-label="Close menu"
          onClick={() => setOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[16.5rem] flex-col border-r border-white/[0.06] bg-graphite transition-transform duration-200 lg:static lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-white/[0.06] px-4">
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5 bg-transparent" onClick={() => setOpen(false)}>
            <HelaCodeLogo size="sm" onDark className="h-10 w-auto" />
            <span className="truncate text-[13px] font-semibold tracking-tight text-white">{adminConfig.name}</span>
          </Link>
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-white/60 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3" aria-label="Admin">
          {adminNav.map((section, index) => (
            <div key={section.label} className={cn(index > 0 && "pt-4")}>
              <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">
                {section.label}
              </p>
              <div className="space-y-0.5">
                {section.items.map((entry) =>
                  isNavParent(entry) ? (
                    <NavParent key={entry.label} entry={entry} pathname={pathname} onNavigate={() => setOpen(false)} />
                  ) : (
                    <NavLink key={entry.href} item={entry} pathname={pathname} onNavigate={() => setOpen(false)} />
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/8 p-3">
          <button
            type="button"
            onClick={() => void signOut()}
            disabled={signingOut}
            className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-[13px] text-white/65 hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b border-white/[0.06] bg-graphite px-4 lg:px-6">
          <button
            type="button"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-white/70 lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-white/80">{currentLabel(pathname)}</p>
            <p className="hidden text-[11px] text-white/40 sm:block">Internal console · not visible to clients</p>
          </div>
          <NotificationBell apiPath="/api/admin/notifications" centerHref="/admin/notifications" variant="admin" />
        </header>
        <main className="flex-1 overflow-x-hidden p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
