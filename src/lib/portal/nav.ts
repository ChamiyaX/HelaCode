import type { LucideIcon } from "lucide-react";
import {
  Bell,
  CreditCard,
  FileText,
  FolderOpen,
  Receipt,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  MessageSquare,
  Briefcase,
} from "lucide-react";

export type PortalNavItem = {
  href: string;
  label: string;
  shortLabel: string;
  icon: LucideIcon;
};

/** Client portal primary navigation. */
export const portalNav: PortalNavItem[] = [
  { href: "/portal/project", label: "Dashboard", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/portal/project/details", label: "Project", shortLabel: "Project", icon: Briefcase },
  {
    href: "/portal/project/requirements",
    label: "Requirements",
    shortLabel: "Brief",
    icon: ListChecks,
  },
  { href: "/portal/project/quotation", label: "Quotation", shortLabel: "Quote", icon: FileText },
  { href: "/portal/project/invoices", label: "Invoices", shortLabel: "Bills", icon: Receipt },
  { href: "/portal/project/payments", label: "Payments", shortLabel: "Pay", icon: CreditCard },
  { href: "/portal/project/files", label: "Files", shortLabel: "Files", icon: FolderOpen },
  { href: "/portal/project/messages", label: "Messages", shortLabel: "Chat", icon: MessageSquare },
  { href: "/portal/project/notifications", label: "Notifications", shortLabel: "Alerts", icon: Bell },
  { href: "/portal/project/support", label: "Support", shortLabel: "Help", icon: LifeBuoy },
];

export function isPortalNavActive(pathname: string, href: string) {
  if (href === "/portal/project") {
    return pathname === "/portal/project";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
