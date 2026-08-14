import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Briefcase,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LayoutGrid,
  MessageCircle,
  Package,
  Settings,
  Share2,
  UserRound,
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

export const adminNav: AdminNavItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/projects", label: "My Works", icon: FolderKanban },
  { href: "/admin/demos", label: "Demo Websites", icon: LayoutGrid },
  { href: "/admin/packages", label: "Packages", icon: Package },
  { href: "/admin/services", label: "Services", icon: Briefcase },
  { href: "/admin/about", label: "About", icon: UserRound },
  { href: "/admin/stats", label: "Portfolio Stats", icon: BarChart3 },
  { href: "/admin/social", label: "Social Links", icon: Share2 },
  { href: "/admin/whatsapp", label: "WhatsApp", icon: MessageCircle },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];
