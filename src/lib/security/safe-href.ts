/**
 * Allow only same-origin relative paths for notification / redirect targets.
 * Blocks //evil.com, javascript:, and path tricks.
 */
export function isSafeAppHref(href: string, allowedPrefixes: string[]): boolean {
  const value = href.trim();
  if (!value.startsWith("/")) return false;
  if (value.startsWith("//") || value.startsWith("/\\")) return false;
  if (value.includes("://") || value.includes("\\")) return false;
  if (/[\s<>'"`]/.test(value)) return false;
  const path = value.split(/[?#]/)[0] ?? value;
  return allowedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function sanitizeAppHref(href: string, allowedPrefixes: string[], fallback: string): string {
  return isSafeAppHref(href, allowedPrefixes) ? href.trim() : fallback;
}

/** Admin login ?next= allowlist. */
export function sanitizeAdminNextPath(next: string | null | undefined): string {
  const value = (next ?? "").trim();
  if (!value) return "/admin";
  if (!isSafeAppHref(value, ["/admin"])) return "/admin";
  return value;
}
