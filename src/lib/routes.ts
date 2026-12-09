/**
 * Site order follows a visitor's journey: what is offered (Services),
 * what it costs (Packages), proof (Work), who is behind it (About),
 * then how to get in touch (Contact).
 */
export const publicRoutes = [
  { href: "/", label: "Home" },
  { href: "/services", label: "Services" },
  { href: "/packages", label: "Packages" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

/** The free quote (/start) is the header CTA button, so it is not repeated here. */
export const primaryNav = [
  ...publicRoutes,
  { href: "/portal", label: "Client Portal" },
] as const;

/** External product link shown in the header next to the main pages. */
export const aiChatbotNav = { href: "https://ai.helacode.lk", label: "Helixa AI" } as const;

export const footerNav = [
  { href: "/services", label: "Services" },
  { href: "/packages", label: "Packages" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/start", label: "Get a Free Quote" },
  { href: "https://ai.helacode.lk", label: "Helixa AI" },
  { href: "/portal", label: "Client Portal" },
] as const;

/** Legal pages, linked from the footer's bottom bar. */
export const legalNav = [{ href: "/privacy", label: "Privacy Policy" }] as const;

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const ctaRoute = {
  href: "/start",
  label: "Get a Free Quote",
} as const;

export function workPath(slug: string) {
  return `/work/${slug}` as const;
}

/** @deprecated Use workPath */
export function projectPath(slug: string) {
  return workPath(slug);
}

/** @deprecated Use workPath */
export function demoPath(slug: string) {
  return workPath(slug);
}

export function packagePath(slug: string) {
  return `/packages#${slug}` as const;
}

export const adminRoute = "/admin" as const;

/** Client portal login. Authenticated home is the project dashboard. */
export const portalRoute = "/portal" as const;
export const portalProjectRoute = "/portal/project" as const;
export const portalNavRoutes = {
  dashboard: "/portal/project",
  details: "/portal/project/details",
  requirements: "/portal/project/requirements",
  quotation: "/portal/project/quotation",
  payments: "/portal/project/payments",
  files: "/portal/project/files",
  messages: "/portal/project/messages",
  support: "/portal/project/support",
} as const;
