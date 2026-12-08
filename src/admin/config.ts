import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  Bell,
  CircleDollarSign,
  ClipboardList,
  FileText,
  FolderOpen,
  HardDrive,
  Receipt,
  Inbox,
  LayoutDashboard,
  ListChecks,
  MessagesSquare,
  Settings,
  Users,
  Wallet,
} from "lucide-react";

export const adminConfig = {
  name: "HelaCode Admin",
  basePath: "/admin",
} as const;

export type AdminNavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** A parent entry that groups related pages as indented sub-items. */
export type AdminNavParent = {
  label: string;
  icon: LucideIcon;
  children: AdminNavLink[];
};

export type AdminNavEntry = AdminNavLink | AdminNavParent;

export type AdminNavSection = {
  label: string;
  items: AdminNavEntry[];
};

export function isNavParent(entry: AdminNavEntry): entry is AdminNavParent {
  return "children" in entry;
}

/**
 * Sidebar order follows the client journey:
 * overview → new business → delivery → billing → setup.
 * Billing documents (quotations, invoices, payments) sit together as sub-items.
 * Website / CMS tools live under Settings.
 */
export const adminNav: AdminNavSection[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "Sales",
    items: [
      { href: "/admin/leads", label: "Leads", icon: Inbox },
      { href: "/admin/clients", label: "Clients", icon: Users },
    ],
  },
  {
    label: "Delivery",
    items: [
      { href: "/admin/client-projects", label: "Projects", icon: ClipboardList },
      { href: "/admin/messages", label: "Messages", icon: MessagesSquare },
      { href: "/admin/project-files", label: "Project Files", icon: FolderOpen },
    ],
  },
  {
    label: "Finance",
    items: [
      {
        label: "Billing",
        icon: Wallet,
        children: [
          { href: "/admin/quotations", label: "Quotations", icon: FileText },
          { href: "/admin/invoices", label: "Invoices", icon: Receipt },
          { href: "/admin/payments", label: "Payments", icon: Banknote },
        ],
      },
    ],
  },
  {
    label: "Setup",
    items: [
      { href: "/admin/questions", label: "Brief Questions", icon: ListChecks },
      { href: "/admin/pricing", label: "Pricing Rules", icon: CircleDollarSign },
      { href: "/admin/storage", label: "Storage", icon: HardDrive },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

/** Every link in the sidebar, flattened (sub-items included). */
export const adminNavLinks: AdminNavLink[] = adminNav.flatMap((section) =>
  section.items.flatMap((entry) => (isNavParent(entry) ? entry.children : [entry])),
);

/** Website / CMS tools linked from Settings (not in the main sidebar). */
export const adminWebsiteLinks: { href: string; label: string; description: string }[] = [
  { href: "/admin/projects", label: "Portfolio (Work)", description: "Case studies on the public Work page" },
  { href: "/admin/demos", label: "Demo Websites", description: "Demo gallery entries" },
  { href: "/admin/packages", label: "Packages", description: "Public package cards" },
  { href: "/admin/services", label: "Services", description: "Services page content" },
  { href: "/admin/about", label: "About", description: "About page copy and portrait" },
  { href: "/admin/stats", label: "Portfolio Stats", description: "Homepage metric strip" },
  { href: "/admin/social", label: "Social Links", description: "Profile URLs in the footer" },
  { href: "/admin/whatsapp", label: "WhatsApp", description: "Floating contact button" },
  { href: "/admin/enquiries", label: "Contact enquiries", description: "Form submissions (also under Leads)" },
  { href: "/admin/settings/notifications", label: "Telegram alerts", description: "Outbound Telegram for contact enquiries" },
];
