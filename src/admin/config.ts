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
} from "lucide-react";

export const adminConfig = {
  name: "HelaCode Admin",
  basePath: "/admin",
} as const;

export type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Primary ops navigation — CMS website tools live under Settings. */
export const adminNav: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/leads", label: "Leads", icon: Inbox },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/client-projects", label: "Projects", icon: ClipboardList },
  { href: "/admin/questions", label: "Questions", icon: ListChecks },
  { href: "/admin/pricing", label: "Pricing", icon: CircleDollarSign },
  { href: "/admin/quotations", label: "Quotations", icon: FileText },
  { href: "/admin/invoices", label: "Invoices", icon: Receipt },
  { href: "/admin/payments", label: "Payments", icon: Banknote },
  { href: "/admin/project-files", label: "Files", icon: FolderOpen },
  { href: "/admin/storage", label: "Storage", icon: HardDrive },
  { href: "/admin/messages", label: "Messages", icon: MessagesSquare },
  { href: "/admin/notifications", label: "Notifications", icon: Bell },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

/** Website / CMS tools linked from Settings (not in the main sidebar). */
export const adminWebsiteLinks: { href: string; label: string; description: string }[] = [
  { href: "/admin/projects", label: "My Works", description: "Portfolio case studies on the public site" },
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
