export const publicRoutes = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/services", label: "Services" },
  { href: "/packages", label: "Packages" },
  { href: "/contact", label: "Contact" },
] as const;

export const primaryNav = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/services", label: "Services" },
  { href: "/packages", label: "Packages" },
  { href: "/contact", label: "Contact" },
] as const;

export const footerNav = [
  { href: "/about", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/services", label: "Services" },
  { href: "/packages", label: "Packages" },
  { href: "/contact", label: "Contact" },
] as const;

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const ctaRoute = {
  href: "/contact",
  label: "Let’s Talk",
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
