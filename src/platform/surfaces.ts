/**
 * App surfaces. Public marketing and the owner CMS stay as they are.
 * The client portal is a separate surface so it does not inherit the
 * marketing nav, catalog, or page transition.
 */
export const surfaces = {
  publicSite: "/",
  admin: "/admin",
  portal: "/portal",
  inquiryApi: "/api/inquiry",
  adminApi: "/api/admin",
  portalApi: "/api/portal",
} as const;

const privatePrefixes = [surfaces.admin, surfaces.portal] as const;

export function isPrivateAppPath(pathname: string) {
  return privatePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
