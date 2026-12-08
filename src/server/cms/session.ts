/** Admin URLs reachable before sign-in (still hidden behind the entry gate when it is enabled). */
export function isPublicAdminPath(pathname: string) {
  return (
    pathname === "/admin/login" ||
    pathname === "/api/admin/auth/login" ||
    pathname === "/api/admin/auth/mfa" ||
    pathname === "/api/admin/auth/logout" ||
    pathname === "/api/admin/auth/session"
  );
}
